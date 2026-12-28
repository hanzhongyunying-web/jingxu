// Use a local runner in a standalone source checkout or the existing studio dependencies.
if(process.env.JX_PLAYWRIGHT)module.exports=require(process.env.JX_PLAYWRIGHT);
else{
 let driver;
 try{driver=require.resolve('playwright-core');}
 catch{driver=require.resolve('../JX-Studio/node_modules/playwright-core');}
 module.exports=require(driver);
}
