const test = require('node:test')
const assert = require('node:assert/strict')
const {PGlite} = require('@electric-sql/pglite')
const {schema,transact} = require('../api/pets')
const rules = require('../js/pets/core')
let n=0
const event = (type,opts={})=>({type,id:(++n).toString(16).padStart(32,'0'),...opts})
const earn = ()=>event('earn',{game:'mango-catcher',level:2})

test('five species, all upgrades, no overspend, invalid awards',()=>{
  for (const species of rules.species) {
    const s=rules.empty()
    assert.throws(()=>rules.apply(s,event('buy')))
    assert.throws(()=>rules.apply(s,{...earn(),level:8}))
    for(let i=0;i<240;i++) rules.apply(s,earn())
    const buy=event('buy')
    rules.apply(s,buy)
    const target=buy.id
    rules.apply(s,event('hatch',{target}),species)
    assert.throws(()=>rules.apply(s,event('hatch',{target}),species))
    for(let from=1;from<10;from++) rules.apply(s,event('upgrade',{target,from}))
    assert.equal(s.coins,0)
    assert.equal(s.pets[0].level,10)
    assert.throws(()=>rules.apply(s,event('upgrade',{target,from:10})))
  }
})
test('egg price rises per egg bought: 10, 50, 100, 150, 200',()=>{
  const s=rules.empty(); s.coins=1000
  const prices=[]
  for(let i=0;i<5;i++){
    prices.push(rules.eggPrice(s))
    const buy=event('buy'); rules.apply(s,buy)
    if(i%2) rules.apply(s,event('hatch',{target:buy.id}),'fox') // hatch must not reset price
  }
  assert.deepEqual(prices,[10,50,100,150,200])
  assert.equal(s.coins,1000-510)
  assert.equal(rules.eggPrice(s),250)
  const poor=rules.empty(); poor.coins=49; poor.pets.push({id:'x',species:'fox',level:1})
  assert.throws(()=>rules.apply(poor,event('buy')))
})
test('PostgreSQL replay, ownership, debit and merge',async t=>{
  const pg=new PGlite()
  t.after(()=>pg.close())
  await pg.exec(schema)
  const db={async query(sql,params){
    const r=await pg.query(sql,params)
    return {...r,rowCount:r.rows.length}
  }}
  const run=(body,user='12345')=>transact(db,user,body)
  const first=earn()
  assert.equal((await run(first)).coins,1)
  assert.equal((await run(first)).coins,1)
  await assert.rejects(run(first,'99999'))
  const buy=event('buy')
  const sync={type:'sync',events:[...Array.from({length:14},earn),buy,event('hatch',{target:buy.id,roll:'fox'})]}
  assert.equal((await run(sync)).coins,5)
  assert.equal((await run(sync)).pets.length,1)
  await assert.rejects(run(sync,'99999'))
  const upgraded=await run(event('upgrade',{target:buy.id,from:1}))
  assert.equal(upgraded.coins,0)
  assert.equal(upgraded.pets[0].level,2)
  await assert.rejects(run(event('buy')))
  await assert.rejects(run({type:'sync',events:[event('buy')]}))
})
test('HTTP session binds verified subject, rejects forgery and revokes logout',async t=>{
  const pg=new PGlite()
  t.after(()=>pg.close())
  const api=require('../api/pets')
  const db={release(){},async query(sql,params){
    const r=await pg.query(sql,params)
    return {...r,rowCount:r.rows.length}
  }}
  t.mock.method(require('../api/_db'),'getPool',()=>({query:s=>pg.exec(s),connect:async()=>db}))
  t.mock.method(require('google-auth-library').OAuth2Client.prototype,'verifyIdToken',async ({idToken})=>{
    if(idToken!=='fixture') throw Error()
    return {getPayload:()=>({sub:'54321',name:'Test'})}
  })
  let cookie
  async function request(body,cred=cookie) {
    const headers={'x-zori-pets':'1',cookie:cred,host:'localhost',origin:'http://localhost'}
    const res={statusCode:200,setHeader(name,v){if(name==='Set-Cookie')cookie=v.split(';')[0]},
      status(n){this.statusCode=n;return this},json(value){this.data=value}}
    await api({method:'POST',headers,body},res)
    return res
  }
  assert.equal((await request({type:'login',credential:'bad'})).statusCode,401)
  assert.equal((await request({type:'login',credential:'fixture'})).data.profile.sub,'54321')
  const old=cookie
  assert.equal((await request({type:'read',sub:'12345'})).statusCode,401)
  assert.equal((await request({...earn(),sub:'54321'})).data.coins,1)
  assert.equal((await request({type:'buy',id:earn().id,sub:'54321'})).statusCode,400)
  assert.equal((await request({type:'logout'})).statusCode,200)
  assert.equal((await request({type:'read',sub:'54321'},old)).statusCode,401)
})
