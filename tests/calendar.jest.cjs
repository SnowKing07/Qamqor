const {spawnSync}=require('node:child_process')
test('calendar and family API integration suite passes',()=>{
 const result=spawnSync(process.execPath,['--test','tests/core.test.ts'],{encoding:'utf8'})
 if(result.status!==0)throw Error(result.stdout+result.stderr)
},30000)
