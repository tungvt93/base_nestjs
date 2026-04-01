WITH ranked_active_tokens AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY user_id
            ORDER BY created_at DESC, id DESC
        ) AS row_num
    FROM refresh_tokens
    WHERE revoked_at IS NULL
)
UPDATE refresh_tokens
SET revoked_at = CURRENT_TIMESTAMP
WHERE id IN (
    SELECT id
    FROM ranked_active_tokens
    WHERE row_num > 1
);

CREATE UNIQUE INDEX "refresh_tokens_one_active_per_user_idx"
ON "refresh_tokens"("user_id")
WHERE "revoked_at" IS NULL;
