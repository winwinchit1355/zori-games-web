// Shared pure economy. No caller-supplied balances, prices or levels for upgrades.
(() => {
  const species = ['dragon','fox','cat','wolf','phoenix']
  const costs = [10,5,10,15,20,25,30,35,40,50]
  const empty = () => ({coins:0, eggs:[], pets:[], favorite:null})
  // Boss egg pricing: 1st egg 10, then 50/100/150/200 (+50 each after).
  // Bought count = unhatched eggs + hatched pets, so no state migration.
  const eggPrice = state => {
    const bought = state.eggs.length + state.pets.length
    return bought === 0 ? 10 : bought * 50
  }
  const validId = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id)
  function apply(state, action, roll) {
    const {id,type,target,game,level} = action
    if (!validId(id)) throw Error('Invalid event')
    const pet = state.pets.find(p => p.id === target)
    let delta = 0
    switch (type) {
      case 'earn':
        if (!['perfect-pour','mango-catcher'].includes(game) ||
            !Number.isSafeInteger(level) || level < 2 || level > (game === 'mango-catcher' ? 7 : 100000))
          throw Error('Invalid level')
        delta = 1
        break
      case 'buy': {
        const price = eggPrice(state)
        if (state.coins < price) throw Error('Earn more coins first')
        state.eggs.push(id)
        delta = -price
        break
      }
      case 'hatch': {
        const index = state.eggs.indexOf(target)
        if (index < 0 || !species.includes(roll)) throw Error('Invalid hatch')
        state.eggs.splice(index,1)
        state.pets.push({id:target,species:roll,level:1})
        state.favorite = target
        break
      }
      case 'upgrade':
        if (!pet || pet.level >= 10 || pet.level !== action.from) throw Error('Check pet level')
        delta = -costs[pet.level]
        if (state.coins + delta < 0) throw Error('Earn more coins first')
        pet.level++
        break
      case 'favorite':
        if (!pet) throw Error('Unknown pet')
        state.favorite = target
        break
      default: throw Error('Unknown action')
    }
    state.coins += delta
    return delta
  }
  const core = {species,costs,empty,validId,apply,eggPrice}
  if (typeof module !== 'undefined') module.exports = core
  else window.PetRules = core
})()
