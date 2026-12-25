const app = require('./src/app');
const db = require('./src/db');

const PORT = process.env.PORT || 3000;

db.initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Aself-Craft server running at http://localhost:${PORT} (${db.isPostgres ? 'PostgreSQL' : 'SQLite'})`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
