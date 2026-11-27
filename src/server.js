const app = require('./app');
const { seed } = require('./database/seeder');

const PORT = process.env.PORT || 3000;

// Seed the database with initial products
seed();

app.listen(PORT, () => {
  console.log(`
  ═══════════════════════════════════════════════════
                                                   
     🪲  BugMagnet API is running!                   
                                                    
     🌐  http://localhost:${PORT}                    
     📚  http://localhost:${PORT}/api-docs           
                                                     
     🐛  Good luck finding all the bugs…             
                                                   
  ═══════════════════════════════════════════════════
  `);
});
