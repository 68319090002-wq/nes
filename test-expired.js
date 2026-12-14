const Database = require("better-sqlite3");

const db = new Database(
    "./backup/college_infirmary_test_18_11.db",
    { fileMustExist: true }
);

try {
    const result = db.prepare(`
        UPDATE medicine_batches
        SET expiry_date = ?
        WHERE batch_id = ?
        AND batch_no = ?
        AND medicine_id = ?
        AND expiry_date = ?
        AND qty_remaining = ?
    `).run(
        "2026-12-07",
        3,
        "LOT-NEAR-001",
        3,
        "2026-12-31",
        50
    );

    if (result.changes !== 1) {
        throw new Error("Unexpected test data");
    }

    console.log("Test expiry updated successfully");
    console.log("Updated rows:", result.changes);

    console.table(
        db.prepare(`
            SELECT * FROM medicine_batches
        `).all()
    );
} finally {
    db.close();
}
