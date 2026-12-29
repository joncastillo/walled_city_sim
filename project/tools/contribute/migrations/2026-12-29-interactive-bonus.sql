-- Award the review when the work arrives, before the private draft and answers are removed.
-- Both submission paths insert a contribution. Retries and repeated passes earn no second bonus.
CREATE TABLE IF NOT EXISTS interactive_rewards(
  contributor TEXT NOT NULL REFERENCES contributors, task TEXT NOT NULL REFERENCES tasks,
  contribution TEXT NOT NULL UNIQUE REFERENCES contributions, tokens INTEGER NOT NULL,
  PRIMARY KEY(contributor,task)
);
CREATE TRIGGER IF NOT EXISTS reward_interactive_review AFTER INSERT ON contributions
WHEN NEW.kind='token' AND NEW.task IS NOT NULL AND NEW.tokens>0
BEGIN
  INSERT INTO interactive_rewards(contributor,task,contribution,tokens)
    SELECT NEW.contributor,NEW.task,NEW.id,10
    WHERE EXISTS(SELECT 1 FROM contributors WHERE id=NEW.contributor AND user_id IS NOT NULL)
      AND 2=(SELECT count(*) FROM helper_questions WHERE task=NEW.task AND contributor=NEW.contributor
             AND stage IN ('accuracy','changes') AND answer IS NOT NULL)
    ON CONFLICT(contributor,task) DO NOTHING;
END;
