import db from "../config/db.js";
 
export const findRelevantHymns = async (keywords, concepts) => {
    const allWords = [...keywords, ...concepts]
        .map((word) => String(word).trim())
        .filter(Boolean);

    if (allWords.length === 0) {
        return [];
    }

    const conditions = allWords.map(() => `t.text LIKE ?`).join(" OR ");
    const values = allWords.map((word) => `%${word}%`);

    const scoreExpr = allWords
        .map(() => `SUM(CASE WHEN t.text LIKE ? THEN 1 ELSE 0 END)`)
        .join(" + ");
    const scoreValues = allWords.map((word) => `%${word}%`);

    const query = `
        SELECT s.hymn, (${scoreExpr}) AS relevance_score
        FROM translations t
        INNER JOIN scriptures s ON s.id = t.scripture_id
        WHERE t.language_id = 13
          AND (${conditions})
        GROUP BY s.hymn
        ORDER BY relevance_score DESC
        LIMIT 30
    `;

    const [rows] = await db.query(query, [...scoreValues, ...values]);

    return rows.map((row) => row.hymn);
};

export const getShabadByHymn = async (hymn) => {
    const query = `
        SELECT
            s.text AS scripture_text,
            t.text AS translation_text
        FROM scriptures s
        LEFT JOIN translations t
            ON t.scripture_id = s.id
           AND t.language_id = 13
        WHERE s.hymn = ?
        ORDER BY s.id
    `;

    const [rows] = await db.query(query, [hymn]);

    return {
        hymn,
        full_text: rows.map((row) => row.scripture_text).filter(Boolean).join(" "),
        translation: rows.map((row) => row.translation_text).filter(Boolean).join(" "),
    };
};