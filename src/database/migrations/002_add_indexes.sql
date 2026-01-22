-- Indexes for frequently searched fields
CREATE INDEX IF NOT EXISTS idx_platforms_name ON job_platforms(name);
CREATE INDEX IF NOT EXISTS idx_platforms_rating ON job_platforms(avg_rating DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- Foreign key indexes
CREATE INDEX IF NOT EXISTS idx_reviews_platform_id ON reviews(platform_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_platform_id ON comments(platform_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);

-- Sorting indexes
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);

-- Composite indexes for complex queries
CREATE INDEX IF NOT EXISTS idx_review_votes_user_review ON review_votes(user_id, review_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_user_comment ON comment_likes(user_id, comment_id);

-- Full text search index for comments
CREATE INDEX IF NOT EXISTS idx_comments_content_gin ON comments USING GIN(to_tsvector('english', content));

-- Industry tags search
CREATE INDEX IF NOT EXISTS idx_platforms_industry_tags ON job_platforms USING GIN(industry_tags);
