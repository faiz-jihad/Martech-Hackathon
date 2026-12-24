use std::sync::OnceLock;
use std::sync::atomic::{AtomicU64, Ordering};
use tokio::sync::broadcast;

static REALTIME_SEQ: AtomicU64 = AtomicU64::new(1);
static REALTIME_TX: OnceLock<broadcast::Sender<u64>> = OnceLock::new();

pub fn sender() -> &'static broadcast::Sender<u64> {
    REALTIME_TX.get_or_init(|| {
        let (tx, _rx) = broadcast::channel(128);
        tx
    })
}

pub fn current_seq() -> u64 {
    REALTIME_SEQ.load(Ordering::Acquire)
}

pub fn subscribe() -> broadcast::Receiver<u64> {
    sender().subscribe()
}

pub fn publish(_event: &str, _applicant_id: i64) {
    let next = REALTIME_SEQ.fetch_add(1, Ordering::AcqRel) + 1;
    let _ = sender().send(next);
}
