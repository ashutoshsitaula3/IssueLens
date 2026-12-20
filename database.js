import { DatabaseSync } from 'node:sqlite'
import {readFileSync} from 'node:fs'
export function connect(path){
 const db=new DatabaseSync(path)
 db.exec('PRAGMA busy_timeout=5000')
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='reviews'").get())db.exec(readFileSync(new URL('./drizzle/0000_mute_leech.sql',import.meta.url),'utf8'))
 return {
  prepare(sql){
   const stmt=db.prepare(sql)
   return {bind(...args){return {all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)}}}
  },
  batch(statements){
   db.exec('BEGIN IMMEDIATE')
   try{const values=statements.map(s=>s.run());db.exec('COMMIT');return values}
   catch(err){db.exec('ROLLBACK');throw err}
  },
  close:()=>db.close()
 }
}
