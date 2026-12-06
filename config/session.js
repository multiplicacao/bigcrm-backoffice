const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);

// Tabela e cookie próprios: não se misturam com a tabela `sessions` do bigcrm-painel.
const store = new MySQLStore({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  createDatabaseTable: true,
  schema: {
    tableName: 'backoffice_sessoes',
    columnNames: { session_id: 'session_id', expires: 'expires', data: 'data' },
  },
});

module.exports = session({
  name: 'bigcrm_bo_sid',
  secret: process.env.SESSION_SECRET,
  store,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 8 * 60 * 60 * 1000, // 8h
    httpOnly: true,
    sameSite: 'lax',
    secure: 'auto', // só em HTTPS (atrás do proxy do Easy Panel, com trust proxy ligado no app)
  },
});
