/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import http from 'node:http';
const port=Number(process.env.PORT||9000);
const fixtures:Record<string,string>={
  companies:`<ENVELOPE><BODY><DATA><COMPANY NAME="Navya Retail" BOOKSFROM="2022-04-01" CURRENCY="INR"/><COMPANY NAME="Mysuru Foods" BOOKSFROM="2023-04-01" CURRENCY="INR"/></DATA></BODY></ENVELOPE>`,
  ledgers:`<ENVELOPE><BODY><DATA><LEDGER NAME="Sales"/><LEDGER NAME="Purchase"/><LEDGER NAME="Cash"/><LEDGER NAME="Bank - HDFC"/></DATA></BODY></ENVELOPE>`,
  balance:`<ENVELOPE><BODY><DATA><LEDGER NAME="Sales" DEBIT="125000.00" CREDIT="98500.00" BALANCE="26500.00" CURRENCY="INR"/></DATA></BODY></ENVELOPE>`,
  vouchers:`<ENVELOPE><BODY><DATA><VOUCHER ID="demo-1001" TYPE="Sales" AMOUNT="1250.00"/><VOUCHER ID="demo-1002" TYPE="Journal" AMOUNT="4800.00"/></DATA></BODY></ENVELOPE>`,
  stock:`<ENVELOPE><BODY><DATA><STOCKITEM SKU="RICE-25" NAME="Demo rice 25kg" QUANTITY="42" UNIT="bags"/><STOCKITEM SKU="OIL-1" NAME="Demo cooking oil" QUANTITY="118" UNIT="units"/></DATA></BODY></ENVELOPE>`,
};
http.createServer((req,res)=>{const operation=new URL(req.url??'/',`http://127.0.0.1:${port}`).searchParams.get('operation')??'companies';if(req.url?.startsWith('/health')){res.writeHead(200,{'content-type':'text/plain'});return res.end('ok')}const xml=fixtures[operation]??fixtures.companies;res.writeHead(200,{'content-type':'application/xml','x-built-by':'mydesignnexus'});res.end(xml);}).listen(port,'127.0.0.1',()=>console.log(`Fake Tally listening on ${port}`));
