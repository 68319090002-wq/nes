const DB = require("better-sqlite3");

const db = new DB(
    "./database/college_infirmary.db",
    {
        readonly: true,
        fileMustExist: true
    }
);

try {
    const rows = db.prepare(`
        SELECT
            b.batch_id,
            b.batch_no,
            b.qty_received_total AS stored_in,
            b.qty_remaining AS stored_remaining,

            COALESCE(SUM(
                CASE
                    WHEN t.transaction_type = 'IN'
                    THEN i.quantity
                    ELSE 0
                END
            ), 0) AS actual_in,

            COALESCE(SUM(
                CASE
                    WHEN t.transaction_type = 'OUT'
                    THEN i.quantity
                    ELSE 0
                END
            ), 0) AS actual_out

        FROM medicine_batches b

        LEFT JOIN stock_transaction_items i
            ON i.batch_id = b.batch_id

        LEFT JOIN stock_transactions t
            ON t.transaction_id = i.transaction_id

        GROUP BY b.batch_id
        ORDER BY b.batch_id
    `).all();

    const results = rows.map(row => {
        const expected =
            row.actual_in - row.actual_out;

        return {
            ...row,
            expected_remaining: expected,
            difference: row.stored_remaining - expected,
            status:
                row.stored_in === row.actual_in &&
                row.stored_remaining === expected
                    ? "PASS"
                    : "FAIL"
        };
    });

    console.table(results);

    const passed = results.filter(
        row => row.status === "PASS"
    ).length;

    console.log("Total batches:", results.length);
    console.log("PASS:", passed);
    console.log("FAIL:", results.length - passed);

} finally {
    db.close();
}
