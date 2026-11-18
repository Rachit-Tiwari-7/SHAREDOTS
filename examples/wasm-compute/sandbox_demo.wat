(module
  ;; Real WASI preview1 module executed inside Sharedots' embedded Wasmtime sandbox.
  ;; Computes sum(i*i for i in 1..=100) = 338350 in WebAssembly and prints confirmation to stdout.
  (import "wasi_snapshot_preview1" "fd_write"
    (func $fd_write (param i32 i32 i32 i32) (result i32)))
  (memory (export "memory") 1)
  (data (i32.const 64) "[wasmtime-sandbox] sum_squares(1..100) verified = 338350\n")

  (func $sum_squares (param $n i32) (result i32)
    (local $i i32)
    (local $acc i32)
    (local.set $i (i32.const 1))
    (local.set $acc (i32.const 0))
    (block $done
      (loop $loop
        (br_if $done (i32.gt_s (local.get $i) (local.get $n)))
        (local.set $acc
          (i32.add (local.get $acc) (i32.mul (local.get $i) (local.get $i))))
        (local.set $i (i32.add (local.get $i) (i32.const 1)))
        (br $loop)
      )
    )
    (local.get $acc)
  )

  (func (export "_start")
    (local $sum i32)
    (local.set $sum (call $sum_squares (i32.const 100)))
    ;; Trap if computed value does not match 338350
    (if (i32.ne (local.get $sum) (i32.const 338350))
      (then (unreachable))
    )
    ;; Write stdout via WASI fd_write(fd=1, iovs=0, iovs_len=1, nwritten=16)
    (i32.store (i32.const 0) (i32.const 64))
    (i32.store (i32.const 4) (i32.const 57))
    (drop (call $fd_write (i32.const 1) (i32.const 0) (i32.const 1) (i32.const 16)))
  )
)
