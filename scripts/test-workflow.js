'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const workflow = JSON.parse(fs.readFileSync(path.join(__dirname,'../workflows/p2-lead-to-opportunity-revenue-system.json'),'utf8').replace(/^\uFEFF/,''));
const node = name => { const n=workflow.nodes.find(n=>n.name===name); assert.ok(n,name); return n; };
const run = (name,input) => new Function('$json',node(name).parameters.jsCode)(input).json;
const valid = {intake_id:'i',external_lead_id:"a'\\b",source:'demo_request',last_name:'X',email:'x@example.com',company_name:'X',country:'Germany',employee_count:30};
let count=0;
function test(name, fn){fn();count++;console.log('PASS '+name)}
for(const [name,input,status] of [
 ['valid',valid,'valid'],['invalid email',{...valid,email:'bad'},'invalid'],['numeric identity',{...valid,external_lead_id:123},'invalid'],['boolean employee count',{...valid,employee_count:true},'invalid'],['integer overflow',{...valid,employee_count:2147483648},'invalid'],['array payload',[],'invalid']
])test(name,()=>assert.equal(run('Validate & Normalize Lead',{body:input}).validation_status,status));
for(const [country,employee_count,status] of [['Germany',30,'Qualified'],['Germany',100,'Qualified'],['Germany',1000,'Qualified'],['Brazil',100,'Disqualified']])test('qualification '+country+' '+employee_count,()=>assert.equal(run('Determine Qualification State',run('Evaluate ICP Fit & Buying Intent',{country,employee_count,source:'demo_request'})).qualification_state,status));
test('no CRM match',()=>assert.equal(run('Validate Salesforce Lookup',{totalSize:0,records:[],done:true}).totalSize,0));
test('ambiguous CRM match',()=>assert.throws(()=>run('Validate Salesforce Lookup',{totalSize:2,records:[{Id:'1'},{Id:'2'}],done:true})));
test('unique CRM match',()=>assert.equal(run('Validate Salesforce Lookup',{totalSize:1,records:[{Id:'1'}],done:true}).totalSize,1));
test('SOQL escaping',()=>{const expression=node('Lookup Lead in Salesforce API').parameters.queryParameters.parameters[0].value.slice(3,-2);const query=new Function('$','return ('+expression+')')(()=>({item:{json:{external_lead_id:valid.external_lead_id}}}));assert.ok(query.includes("a\\'\\\\b"));});
test('workflow graph',()=>{const names=new Set(workflow.nodes.map(n=>n.name));assert.equal(names.size,workflow.nodes.length);for(const [name,connection] of Object.entries(workflow.connections)){assert.ok(names.has(name));for(const branch of connection.main??[])for(const e of branch)assert.ok(names.has(e.node));}assert.equal(workflow.connections['Automatic Routing Allowed?'].main[1][0].node,'Record Routing Review');assert.equal(workflow.active,false);});
console.log('Passed '+count+' static workflow tests; no live integration executed.');
