use crate::protocol::{compute_request_signature, now_sec, ArtifactRef};
use anyhow::{anyhow, bail, Context, Result};
use reqwest::header::{HeaderMap, HeaderValue, RANGE};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::{Read, Seek, SeekFrom, Write};
use std::path::{Path, PathBuf};
use tracing::{debug, info, warn};

const CHUNK_SIZE_BYTES: usize = 2 * 1024 * 1024; // 2 MiB chunks

#[derive(Clone)]
pub struct ArtifactClient {
    http: reqwest::Client,
    base_url: String,
    room_id: String,
    room_secret: String,
    cache_dir: PathBuf,
    cache_max_bytes: u64,
}

impl ArtifactClient {
    pub fn new(
        base_url: String,
        room_id: String,
        room_secret: String,
        cache_dir: PathBuf,
        cache_max_bytes: u64,
    ) -> Result<Self> {
        fs::create_dir_all(&cache_dir)?;
        let http = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(120))
            .build()?;
        Ok(Self {
            http,
            base_url: base_url.trim_end_matches('/').to_string(),
            room_id,
            room_secret,
            cache_dir,
            cache_max_bytes,
        })
    }

    fn auth_headers(&self, method: &str, path: &str) -> Result<HeaderMap> {
        let ts = now_sec();
        let sig = compute_request_signature(&self.room_secret, method, path, ts, &self.room_id);
        let mut headers = HeaderMap::new();
        headers.insert("x-sharedots-room", HeaderValue::from_str(&self.room_id)?);
        headers.insert("x-sharedots-ts", HeaderValue::from_str(&ts.to_string())?);
        headers.insert("x-sharedots-sig", HeaderValue::from_str(&sig)?);
        Ok(headers)
    }

    /// Fetch an artifact using the content-addressed cache when possible,
    /// otherwise download in chunks with HTTP Range resume and SHA-256 verification.
    pub async fn fetch_to_path(&self, artifact: &ArtifactRef, dest_path: &Path) -> Result<()> {
        let expected_sha = artifact.sha256.to_lowercase();
        let cached_path = self.cache_dir.join(&expected_sha);

        if cached_path.exists() {
            if let Ok(actual_sha) = compute_file_sha256(&cached_path) {
                if actual_sha == expected_sha {
                    debug!(
                        artifact_id = %artifact.artifact_id,
                        sha256 = %expected_sha,
                        "Cache hit for artifact"
                    );
                    copy_or_link(&cached_path, dest_path)?;
                    return Ok(());
                } else {
                    warn!(artifact_id = %artifact.artifact_id, "Corrupt cached artifact, re-downloading");
                    let _ = fs::remove_file(&cached_path);
                }
            }
        }

        let part_path = self
            .cache_dir
            .join(format!("{}.{}.part", expected_sha, uuid::Uuid::new_v4()));

        let path = format!("/api/artifacts/{}", artifact.artifact_id);
        let url = format!("{}{}", self.base_url, path);

        let mut offset: u64 = 0;
        let total = artifact.size_bytes;

        let mut file = fs::OpenOptions::new()
            .create(true)
            .write(true)
            .read(true)
            .truncate(false)
            .open(&part_path)?;

        if total == 0 {
            // Handle 0-byte artifact cleanly
            let headers = self.auth_headers("GET", &path)?;
            let resp = self.http.get(&url).headers(headers).send().await?;
            if !resp.status().is_success() {
                let _ = fs::remove_file(&part_path);
                bail!("failed to download empty artifact {}: HTTP {}", artifact.artifact_id, resp.status());
            }
            let bytes = resp.bytes().await?;
            file.write_all(&bytes)?;
        } else {
            let mut attempts = 0u32;
            while offset < total {
                let end = (offset + CHUNK_SIZE_BYTES as u64 - 1).min(total - 1);
                let mut headers = self.auth_headers("GET", &path)?;
                headers.insert(RANGE, HeaderValue::from_str(&format!("bytes={}-{}", offset, end))?);

                let resp_res = self.http.get(&url).headers(headers).send().await;
                match resp_res {
                    Ok(resp) if resp.status().is_success() || resp.status().as_u16() == 206 => {
                        let status_code = resp.status().as_u16();
                        let chunk = resp.bytes().await?;
                        if status_code == 200 && offset == 0 {
                            file.seek(SeekFrom::Start(0))?;
                            file.write_all(&chunk)?;
                            offset = chunk.len() as u64;
                        } else {
                            file.seek(SeekFrom::Start(offset))?;
                            file.write_all(&chunk)?;
                            offset += chunk.len() as u64;
                        }
                        if chunk.is_empty() {
                            attempts += 1;
                            if attempts >= 3 {
                                let _ = fs::remove_file(&part_path);
                                bail!("empty chunk received during download of {}", artifact.artifact_id);
                            }
                        } else {
                            attempts = 0;
                        }
                    }
                    Ok(resp) => {
                        attempts += 1;
                        let status = resp.status();
                        if attempts >= 3 {
                            let _ = fs::remove_file(&part_path);
                            bail!("artifact download failed for {}: HTTP {}", artifact.artifact_id, status);
                        }
                        tokio::time::sleep(std::time::Duration::from_millis(250 * attempts as u64)).await;
                    }
                    Err(err) => {
                        attempts += 1;
                        if attempts >= 3 {
                            let _ = fs::remove_file(&part_path);
                            return Err(err).context("artifact download network error");
                        }
                        tokio::time::sleep(std::time::Duration::from_millis(250 * attempts as u64)).await;
                    }
                }
            }
        }
        file.flush()?;
        drop(file);

        let actual_sha = compute_file_sha256(&part_path)?;
        if actual_sha != expected_sha {
            let _ = fs::remove_file(&part_path);
            bail!(
                "ARTIFACT_CORRUPT: SHA-256 mismatch for {} (expected {}, got {})",
                artifact.artifact_id,
                expected_sha,
                actual_sha
            );
        }

        // Atomic move into content-addressed cache (ignore error if another concurrent task cached it first)
        if !cached_path.exists() {
            if fs::rename(&part_path, &cached_path).is_err() {
                let _ = fs::copy(&part_path, &cached_path);
                let _ = fs::remove_file(&part_path);
            }
        } else {
            let _ = fs::remove_file(&part_path);
        }

        info!(
            artifact_id = %artifact.artifact_id,
            bytes = total,
            sha256 = %expected_sha,
            "Downloaded and verified artifact"
        );
        copy_or_link(&cached_path, dest_path)?;
        self.evict_cache_lru(&expected_sha);
        Ok(())
    }

    /// Enforce maximum local artifact cache size using LRU eviction by modification time.
    fn evict_cache_lru(&self, preserve_sha: &str) {
        let Ok(entries) = fs::read_dir(&self.cache_dir) else {
            return;
        };
        let mut files: Vec<(PathBuf, u64, std::time::SystemTime)> = Vec::new();
        let mut total_size: u64 = 0;

        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                if name.ends_with(".part") || name == preserve_sha {
                    if let Ok(meta) = entry.metadata() {
                        total_size = total_size.saturating_add(meta.len());
                    }
                    continue;
                }
            }
            if let Ok(meta) = entry.metadata() {
                let len = meta.len();
                total_size = total_size.saturating_add(len);
                let mtime = meta.modified().unwrap_or(std::time::SystemTime::UNIX_EPOCH);
                files.push((path, len, mtime));
            }
        }

        if total_size <= self.cache_max_bytes {
            return;
        }

        // Oldest modified files evicted first
        files.sort_by_key(|(_p, _len, mtime)| *mtime);
        for (path, len, _) in files {
            if total_size <= self.cache_max_bytes {
                break;
            }
            if fs::remove_file(&path).is_ok() {
                total_size = total_size.saturating_sub(len);
                debug!(evicted = %path.display(), freed_bytes = len, "Evicted cached artifact (LRU cap)");
            }
        }
    }

    /// Upload a file using chunked HTTP upload with per-chunk and final SHA-256 integrity verification.
    pub async fn upload_file(
        &self,
        file_path: &Path,
        filename: &str,
        job_id: &str,
    ) -> Result<ArtifactRef> {
        let meta = fs::metadata(file_path)?;
        let size_bytes = meta.len();
        let sha256 = compute_file_sha256(file_path)?;

        // Step 1: Init chunked upload
        let init_path = "/api/artifacts/init";
        let init_headers = self.auth_headers("POST", init_path)?;
        let init_body = serde_json::json!({
            "roomId": self.room_id,
            "jobId": job_id,
            "filename": filename,
            "sizeBytes": size_bytes,
            "sha256": sha256,
        });
        let init_resp = self
            .http
            .post(format!("{}{}", self.base_url, init_path))
            .headers(init_headers)
            .json(&init_body)
            .send()
            .await?;

        if !init_resp.status().is_success() {
            let status = init_resp.status();
            let text = init_resp.text().await.unwrap_or_default();
            bail!("artifact init failed ({}): {}", status, text);
        }

        let init_json: serde_json::Value = init_resp.json().await?;
        let artifact_id = init_json["artifactId"]
            .as_str()
            .ok_or_else(|| anyhow!("missing artifactId in init response"))?
            .to_string();

        // Step 2: Upload chunks with per-chunk SHA-256 header
        let mut file = fs::File::open(file_path)?;
        let mut buf = vec![0u8; CHUNK_SIZE_BYTES];
        let mut chunk_index: u64 = 0;

        loop {
            let n = file.read(&mut buf)?;
            if n == 0 && chunk_index > 0 {
                break;
            }
            let slice = &buf[..n];
            let chunk_sha = hex::encode(Sha256::digest(slice));
            let chunk_path = format!("/api/artifacts/{}/chunks/{}", artifact_id, chunk_index);
            let mut headers = self.auth_headers("PUT", &chunk_path)?;
            headers.insert("x-chunk-sha256", HeaderValue::from_str(&chunk_sha)?);
            headers.insert("content-type", HeaderValue::from_static("application/octet-stream"));

            let resp = self
                .http
                .put(format!("{}{}", self.base_url, chunk_path))
                .headers(headers)
                .body(slice.to_vec())
                .send()
                .await?;

            if !resp.status().is_success() {
                let status = resp.status();
                let text = resp.text().await.unwrap_or_default();
                bail!("chunk {} upload failed ({}): {}", chunk_index, status, text);
            }

            chunk_index += 1;
            if n == 0 {
                break;
            }
        }

        // Step 3: Finalize upload and verify full SHA-256
        let fin_path = format!("/api/artifacts/{}/finalize", artifact_id);
        let fin_headers = self.auth_headers("POST", &fin_path)?;
        let fin_body = serde_json::json!({
            "totalChunks": chunk_index,
            "sha256": sha256,
        });
        let fin_resp = self
            .http
            .post(format!("{}{}", self.base_url, fin_path))
            .headers(fin_headers)
            .json(&fin_body)
            .send()
            .await?;

        if !fin_resp.status().is_success() {
            let status = fin_resp.status();
            let text = fin_resp.text().await.unwrap_or_default();
            bail!("artifact finalize failed ({}): {}", status, text);
        }

        Ok(ArtifactRef {
            artifact_id,
            filename: filename.to_string(),
            sha256,
            size_bytes,
            shared: Some(false),
        })
    }
}

pub fn compute_file_sha256(path: &Path) -> Result<String> {
    let mut file = fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

fn copy_or_link(src: &Path, dest: &Path) -> Result<()> {
    if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent)?;
    }
    if dest.exists() {
        let _ = fs::remove_file(dest);
    }
    // Hard link when on same volume for zero-copy cache hits; fall back to copy
    if fs::hard_link(src, dest).is_err() {
        fs::copy(src, dest)?;
    }
    Ok(())
}
