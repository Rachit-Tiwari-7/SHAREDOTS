use serde::{Deserialize, Deserializer};

/// Deserialize a u64 from either an integer or a whole-number float64 (which JS `msgpackr` emits
/// for JS numbers exceeding 32 bits, such as timestamps and byte sizes > 4 GiB).
pub fn de_u64<'de, D>(deserializer: D) -> std::result::Result<u64, D::Error>
where
    D: Deserializer<'de>,
{
    struct U64Visitor;
    impl<'de> serde::de::Visitor<'de> for U64Visitor {
        type Value = u64;
        fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
            f.write_str("a non-negative integer or whole float64")
        }
        fn visit_u64<E: serde::de::Error>(self, v: u64) -> std::result::Result<u64, E> {
            Ok(v)
        }
        fn visit_i64<E: serde::de::Error>(self, v: i64) -> std::result::Result<u64, E> {
            if v < 0 {
                return Err(E::custom(format!("negative integer {} for u64", v)));
            }
            Ok(v as u64)
        }
        fn visit_f64<E: serde::de::Error>(self, v: f64) -> std::result::Result<u64, E> {
            if !v.is_finite() || v < 0.0 || v.fract() != 0.0 {
                return Err(E::custom(format!("invalid float {} for u64", v)));
            }
            Ok(v as u64)
        }
    }
    deserializer.deserialize_any(U64Visitor)
}

pub fn de_opt_u64<'de, D>(deserializer: D) -> std::result::Result<Option<u64>, D::Error>
where
    D: Deserializer<'de>,
{
    let val: Option<serde_json::Value> = Option::deserialize(deserializer)?;
    match val {
        None | Some(serde_json::Value::Null) => Ok(None),
        Some(serde_json::Value::Number(n)) => {
            if let Some(u) = n.as_u64() {
                Ok(Some(u))
            } else if let Some(f) = n.as_f64() {
                if f.is_finite() && f >= 0.0 && f.fract() == 0.0 {
                    Ok(Some(f as u64))
                } else {
                    Err(serde::de::Error::custom(format!(
                        "invalid float {} for Option<u64>",
                        f
                    )))
                }
            } else {
                Err(serde::de::Error::custom("invalid number for Option<u64>"))
            }
        }
        Some(other) => Err(serde::de::Error::custom(format!(
            "unexpected value {} for Option<u64>",
            other
        ))),
    }
}
