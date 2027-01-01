'use strict'
const fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/^\uFEFF/,'')
const game=path.resolve(__dirname,'../docs/index.html')
const music=JSON.parse(read('../runtime/earth-tracks.js').replace(/^const earthTracks=/,'').replace(/;\s*$/,''))[0]
const icons=read('../runtime/art.js')
const code=[
 '/*\n'+read('../runtime/LICENSE')+'\n*/\nconst THREE={};(function(exports){\n'+read('../runtime/three.cjs')+'\n})(THREE)',
 read('../runtime/takes.js'),read('../runtime/impact-audio.js'),read('../runtime/audio.js'),
 'const createWeaver=(()=>{\n'+['atelier','portrait-volume','gold','locks','skirt','parasol','sleeve','locomotion','weaver-light','crimson'].map(f=>read(f+'.js')).join('\n;\n')+'\nreturn createWeaver})()',
 ...['district:createDistrict','rites:createRites','wind:createWind'].map(k=>{
  const [f,name]=k.split(':')
  const helpers=f==='rites'?read('ground-ink.js')+'\n':''
  return 'const '+name+'=(()=>{\n'+helpers+read(f+'.js')+'\nreturn '+name+'})()'
 }),
 '(()=>{ "use strict";const soundtrack="'+music+'";\n'+icons+'\n'+
 ['landscape','stage','city','storm','blood','meteor','ice','sky-spells','spells','hud','battle','camera','spray','reflection-rig','cel','weather','portrait','sky-art','flight','swing','thread-art','roam','ink-step','controls'].map(f=>read(f+'.js')).join('\n;\n')+'\n})()'
].join('\n;\n')
new Function(code)
const html=read('index.html').replace('/*STYLE*/',()=>read('game.css')).replace('/*GAME*/',()=>code.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync(game,html)
console.log(path.basename(game),Buffer.byteLength(html))
