// Local development server. On Vercel, api/index.js loads app.js instead.
require('dotenv').config();
const app = require('./app');

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Proctor X API is running on http://localhost:${port}/api`);
});
