/* eslint-env mocha */

const { EOL } = require('os')
const { PassThrough, Readable } = require('stream')
const expect = require('chai').expect
const xml2csv = require('../lib')

async function convert (xml, headerMap) {
  const csvStream = new PassThrough()
  let csv = ''
  csvStream.on('data', chunk => { csv += chunk })
  await xml2csv({ xmlStream: Readable.from([xml]), csvStream, rootXMLElement: 'Row', headerMap })
  return csv.split(EOL)
}

describe('Column defaults', function () {
  it('fills empty or missing fields without replacing existing values', async function () {
    const rows = await convert('<Rows><Row><Age>0</Age><Name/></Row><Row><Name>Ada</Name></Row></Rows>', [
      ['Age', 'age', 'integer', null, 42],
      ['Name', 'name', 'string', null, 'Unknown'],
      ['City', 'city', 'string']
    ])
    expect(rows).to.eql(['age,name,city', '0,"Unknown",', '42,"Ada",', ''])
  })

  it('adds constant columns and escapes their values like XML fields', async function () {
    const rows = await convert('<Row><null>ignore</null></Row>', [
      [null, 'source', 'string', null, 'A, "B"'],
      [null, 'count', 'integer', null, 0]
    ])
    expect(rows).to.eql(['source,count', '"A, ""B""",0', ''])
  })

  it('uses the mapped parent for nested fields', async function () {
    const rows = await convert('<Rows><Row><Home><City>York</City></Home></Row><Row><City>Bath</City></Row></Rows>', [
      ['City', 'home', 'string', 'Home', 'Unknown'],
      ['City', 'legacy', 'string', 'Home']
    ])
    expect(rows).to.eql(['home,legacy', '"York","York"', '"Unknown","Bath"', ''])
  })
})
