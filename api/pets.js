const { OAuth2Client } = require('google-auth-library')
const { randomBytes, randomInt, createHash } = require('node:crypto')
const database = require('./_db')
const rules = require('../js/pets/core')
const google = new OAuth2Client()
const audience = '222936561356-06p0tcaqodhas6q7iq3dgukivh3t5ba9.apps.googleusercontent.com'
const hash = token => createHash('sha256').update(token).digest('hex')
const schema = `
CREATE TABLE IF NOT EXISTS pet_wallets (
 player text PRIMARY KEY, state jsonb NOT NULL, updated timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS pet_sessions (
 digest text PRIMARY KEY, player text NOT NULL, expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS pet_events (
 id text PRIMARY KEY, player text NOT NULL, kind text NOT NULL, delta integer NOT NULL,
 created timestamptz DEFAULT now(), seq bigserial);
CREATE INDEX IF NOT EXISTS pet_player_events ON pet_events(player,created);
CREATE TABLE IF NOT EXISTS google_users (
 sub text PRIMARY KEY, name text, email text, picture text,
 first_seen timestamptz DEFAULT now(), last_seen timestamptz DEFAULT now());`
let ready
function check(ok, status=400) {
  if (!ok) throw Object.assign(Error('Rejected'),{status})
}
async function transact(db, player, body) {
  await db.query('INSERT INTO pet_wallets(player,state) VALUES($1,$2) ON CONFLICT DO NOTHING',[player,rules.empty()])
  const {rows:[{state}]} = await db.query('SELECT state FROM pet_wallets WHERE player=$1 FOR UPDATE',[player])
  if (body.type === 'read') return state
  const sync = body.type === 'sync'
  const events = sync ? body.events : [body]
  check(Array.isArray(events) && events.length && events.length <= 10000)
  const ids = events.map(e=>e?.id)
  check(ids.every(rules.validId) && new Set(ids).size === ids.length)
  const prior = await db.query('SELECT id,player FROM pet_events WHERE id=ANY($1::text[])',[ids])
  if (prior.rowCount) {
    check(prior.rowCount === ids.length && prior.rows.every(r=>r.player===player),409)
    return state
  }
  const wallet = sync ? rules.empty() : state
  const deltas = [], kinds = []
  for (const e of events) {
    try {
      const roll = sync ? e.roll : rules.species[randomInt(5)]
      deltas.push(rules.apply(wallet,e,roll))
      kinds.push((sync ? 'guest:' : '')+(e.type === 'earn' ? e.game : e.type))
    } catch { check(false) }
  }
  if (sync) {
    const imports = await db.query("SELECT count(*)::int AS n FROM pet_events WHERE player=$1 AND kind LIKE 'guest:%' AND created>now()-interval '24 hours'",[player])
    check(imports.rows[0].n + events.length <= 10000,429)
    state.coins += wallet.coins
    state.eggs.push(...wallet.eggs)
    state.pets.push(...wallet.pets)
    state.favorite ||= wallet.favorite
  }
  if (!sync && deltas.includes(1)) {
    const recent = await db.query("SELECT count(*)::int AS n FROM pet_events WHERE player=$1 AND delta=1 AND kind NOT LIKE 'guest:%' AND created>now()-interval '24 hours'",[player])
    check(recent.rows[0].n + deltas.filter(d=>d===1).length <= 3000,429)
  }
  await db.query('INSERT INTO pet_events(id,player,kind,delta) SELECT id,$1,kind,delta FROM unnest($2::text[],$3::text[],$4::int[]) AS t(id,kind,delta)',[player,ids,kinds,deltas])
  await db.query('UPDATE pet_wallets SET state=$2,updated=now() WHERE player=$1',[player,state])
  return state
}
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store')
  let db
  try {
    check(req.method==='POST',405)
    check(req.headers['x-zori-pets']==='1' && (!req.headers.origin || new URL(req.headers.origin).host===req.headers.host),403)
    const body = typeof req.body==='string' ? JSON.parse(req.body) : req.body
    check(body && typeof body.type==='string')
    const token = req.headers.cookie?.match(/(?:^|; *)zori_pet=([a-f0-9]{64})(?:;|$)/)?.[1]
    const cookie = value => res.setHeader('Set-Cookie', 'zori_pet='+value+'; HttpOnly; SameSite=Lax; Path=/api/pets; Max-Age='+(value?604800:0)+(process.env.VERCEL ? '; Secure':''))
    let profile
    if (body.type==='login') {
      try {
        const ticket = await google.verifyIdToken({idToken:body.credential,audience})
        const {sub,name,email,picture} = ticket.getPayload()
        profile = {sub,name:name||email||'Player',email,picture}
      } catch { check(false,401) }
    } else check(token,401)
    const pool = database.getPool()
    await (ready ||= pool.query(schema).catch(e=>{ ready=null; throw e }))
    db = await pool.connect()
    await db.query('BEGIN')
    if (profile || body.type==='logout') {
      await db.query('DELETE FROM pet_sessions WHERE digest=$1 OR expires<now()',[hash(token||'')])
      const value = profile ? randomBytes(32).toString('hex') : ''
      if (profile) await db.query("INSERT INTO pet_sessions VALUES($1,$2,now()+interval '7 days')",[hash(value),profile.sub])
      // Persist Google profile for the admin Google Users list.
      if (profile) await db.query(`INSERT INTO google_users(sub,name,email,picture) VALUES($1,$2,$3,$4)
        ON CONFLICT(sub) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,
        picture=EXCLUDED.picture,last_seen=now()`,[profile.sub,profile.name,profile.email||null,profile.picture||null])
      await db.query('COMMIT')
      cookie(value)
      return res.json({profile})
    }
    const session = await db.query('SELECT player FROM pet_sessions WHERE digest=$1 AND expires>now()',[hash(token)])
    check(session.rowCount && session.rows[0].player===body.sub,401)
    const state = await transact(db,body.sub,body)
    await db.query('COMMIT')
    res.json(state)
  } catch (e) {
    if (db) await db.query('ROLLBACK').catch(()=>{})
    res.status(e.status || (e instanceof SyntaxError ? 400 : 503)).json({error:'Wallet unavailable'})
  } finally { db?.release() }
}
module.exports.transact = transact
module.exports.schema = schema
