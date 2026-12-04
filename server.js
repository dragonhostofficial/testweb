const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const path = require('path');

const app = express();
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const SITE_FILE = path.join(DATA, 'site.json');
const ADMIN_FILE = path.join(DATA, 'admin.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error('SESSION_SECRET missing/too short. Run install.sh or configure .env.');
  process.exit(1);
}
if (!fs.existsSync(DATA)) fs.mkdirSync(DATA, {recursive:true});
if (!fs.existsSync(SITE_FILE)) fs.copyFileSync(path.join(DATA, 'site.example.json'), SITE_FILE);

app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
app.use(helmet({contentSecurityPolicy: false}));
app.use(express.json({limit:'256kb'}));
app.use(express.urlencoded({extended:false, limit:'32kb'}));

const sessionOptions = {
  name: 'dragonhost.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {httpOnly:true, sameSite:'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8*60*60*1000}
};
if (process.env.MONGO_URL) {
  sessionOptions.store = MongoStore.create({mongoUrl:process.env.MONGO_URL, collectionName:'dragonhost_sessions'});
} else {
  console.warn('WARNING: MONGO_URL is not set. Using temporary in-memory sessions; configure MongoDB for persistent production sessions.');
}
app.use(session(sessionOptions));

const loginLimiter = rateLimit({windowMs:15*60*1000, limit:10, standardHeaders:true, legacyHeaders:false});
const readSite = () => JSON.parse(fs.readFileSync(SITE_FILE, 'utf8'));
const writeSite = data => fs.writeFileSync(SITE_FILE, JSON.stringify(data, null, 2), {mode:0o600});
const isAdmin = (req,res,next) => req.session && req.session.admin ? next() : res.status(401).json({error:'Please sign in again.'});

app.get('/api/site', (req,res) => {
  try { res.json(readSite()); } catch(e) { res.status(500).json({error:'Could not load site settings.'}); }
});
app.post('/api/login', loginLimiter, async (req,res) => {
  try {
    const {email,password} = req.body || {};
    const admin = JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8'));
    if (!email || !password || email.toLowerCase() !== admin.email.toLowerCase() || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({error:'Invalid email or password.'});
    }
    req.session.regenerate(err => {
      if (err) return res.status(500).json({error:'Could not create session.'});
      req.session.admin = true;
      req.session.email = admin.email;
      req.session.save(() => res.json({ok:true}));
    });
  } catch(e) { res.status(500).json({error:'Admin account not configured. Run install.sh.'}); }
});
app.get('/api/me', (req,res) => res.json({authenticated:!!(req.session && req.session.admin), email:req.session.email || ''}));
app.post('/api/logout', isAdmin, (req,res) => req.session.destroy(() => res.json({ok:true})));
app.put('/api/site', isAdmin, (req,res) => {
  const data = req.body;
  if (!data || typeof data !== 'object' || Array.isArray(data) || JSON.stringify(data).length > 200000) {
    return res.status(400).json({error:'Invalid settings or settings are too large.'});
  }
  if (typeof data.brand !== 'string' || typeof data.discord !== 'string' || !data.discord.startsWith('https://')) {
    return res.status(400).json({error:'Brand and a valid HTTPS Discord URL are required.'});
  }
  try { writeSite(data); res.json({ok:true}); } catch(e) { res.status(500).json({error:'Could not save settings.'}); }
});
app.use(express.static(path.join(ROOT,'public'), {extensions:['html']}));
app.get('*', (req,res) => res.sendFile(path.join(ROOT,'public','index.html')));

app.listen(PORT, HOST, () => console.log(`DragonHost running at http://${HOST}:${PORT}`));
