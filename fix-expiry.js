const DB = require("better-sqlite3");

const db = new DB(
    "./database/college_infirmary.db",
    { fileMustExist: true }
);

try {
    db.pragma("foreign_keys = ON");

    const fixExpiry = db.transaction(() => {
        const result = db.prepare(`
            UPDATE medicine_batches
            SET expiry_date = ?
            WHERE batch_id = ?
            AND medicine_id = ?
            AND batch_no = ?
            AND expiry_date = ?
            AND qty_remaining = ?
        `).run(
            "2027-12-31",
            2,
            2,
            "LOT-LOW-001",
            "2570-12-31",
            0
        );

        if (result.changes !== 1) {
            throw new Error("Unexpected data");
        }

        return result.changes;
    });

    const changes = fixExpiry();

    console.log("Expiry updated successfully");
    console.log("Updated rows:", changes);

    console.table(
        db.prepare(`
            SELECT batch_id,
                   batch_no,
                   expiry_date,
                   qty_remaining
            FROM medicine_batches
        `).all()
    );

} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    db.close();
}
