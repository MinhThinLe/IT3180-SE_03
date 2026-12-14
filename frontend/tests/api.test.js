import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { api, apiRequest, ApiError } from '../src/api.js'

const originalFetch = globalThis.fetch
const originalWindow = globalThis.window

function createResponse({ status = 200, body = '', contentType = 'application/json' } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: {
      get(name) {
        return name.toLowerCase() === 'content-type' ? contentType : null
      },
    },
    async text() {
      return body
    },
  }
}

beforeEach(() => {
  globalThis.fetch = async () => createResponse({ body: '{"ok":true}' })
  globalThis.window = { dispatchEvent() {} }
})

afterEach(() => {
  globalThis.fetch = originalFetch
  if (originalWindow === undefined) {
    delete globalThis.window
  } else {
    globalThis.window = originalWindow
  }
})

describe('apiRequest', () => {
  it('sends requests to the /api prefix with same-origin credentials', async () => {
    let requestUrl
    let requestOptions
    globalThis.fetch = async (url, options) => {
      requestUrl = url
      requestOptions = options
      return createResponse({ body: '{"result":"ok"}' })
    }

    const result = await apiRequest('/role')

    assert.equal(requestUrl, '/api/role')
    assert.equal(requestOptions.method, 'GET')
    assert.equal(requestOptions.credentials, 'same-origin')
    assert.equal(requestOptions.headers.Accept, 'application/json, text/plain;q=0.9')
    assert.deepEqual(result, { result: 'ok' })
  })

  it('serializes a request body as JSON', async () => {
    let requestOptions
    globalThis.fetch = async (_url, options) => {
      requestOptions = options
      return createResponse({ status: 204 })
    }

    const result = await apiRequest('/user/new', {
      method: 'POST',
      body: { username: 'demo' },
    })

    assert.equal(requestOptions.method, 'POST')
    assert.equal(requestOptions.headers['Content-Type'], 'application/json')
    assert.equal(requestOptions.body, '{"username":"demo"}')
    assert.equal(result, null)
  })

  it('converts HTTP errors to ApiError with a status-specific fallback', async () => {
    globalThis.fetch = async () => createResponse({ status: 403, body: '' })

    await assert.rejects(apiRequest('/protected'), (error) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 403)
      assert.equal(error.message, 'Tài khoản không có quyền thực hiện thao tác này.')
      return true
    })
  })

  it('notifies the application when the session has expired', async () => {
    let eventName
    globalThis.window = {
      dispatchEvent(event) {
        eventName = event.type
      },
    }
    globalThis.fetch = async () => createResponse({ status: 401, body: '' })

    await assert.rejects(apiRequest('/role'), ApiError)
    assert.equal(eventName, 'bluemoon:unauthorized')
  })

  it('wraps network errors in ApiError', async () => {
    globalThis.fetch = async () => {
      throw new Error('Network unavailable')
    }

    await assert.rejects(apiRequest('/role'), (error) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 0)
      assert.match(error.message, /Không thể kết nối đến máy chủ/)
      return true
    })
  })
})

describe('api helpers', () => {
  it('encodes login credentials in the Authorization header', async () => {
    let requestOptions
    globalThis.fetch = async (_url, options) => {
      requestOptions = options
      return createResponse({ status: 204 })
    }

    await api.login('demo', 'secret')

    assert.equal(requestOptions.method, 'POST')
    assert.equal(requestOptions.headers.Authorization, 'Basic ZGVtbzpzZWNyZXQ=')
  })

  it('returns the roles array from the API response', async () => {
    globalThis.fetch = async () => createResponse({ body: '{"roles":["admin","resident"]}' })

    assert.deepEqual(await api.roles(), ['admin', 'resident'])
  })

  it('loads a resident detail by id', async () => {
    let requestUrl
    globalThis.fetch = async (url) => {
      requestUrl = url
      return createResponse({ body: '{"name":"Alice","gender":1}' })
    }

    const result = await api.residentInfo(12)

    assert.equal(requestUrl, '/api/resident/12/info')
    assert.deepEqual(result, { name: 'Alice', gender: 1 })
  })

  it('posts a new resident and keeps the plain-text response', async () => {
    let requestUrl
    let requestOptions
    globalThis.fetch = async (url, options) => {
      requestUrl = url
      requestOptions = options
      return createResponse({ body: 'Add resident OK', contentType: 'text/plain' })
    }

    const payload = {
      name: 'Nguyễn Văn A',
      gender: 0,
      'date-of-birth': 946684800,
      'moved-in': 1700000000,
      apartment: 101,
    }
    const result = await api.createResident(payload)

    assert.equal(requestUrl, '/api/resident/new')
    assert.equal(requestOptions.method, 'POST')
    assert.equal(requestOptions.body, JSON.stringify(payload))
    assert.equal(result, 'Add resident OK')
  })

  it('loads approved vehicles for an apartment', async () => {
    let requestUrl
    globalThis.fetch = async (url) => {
      requestUrl = url
      return createResponse({ body: '{"vehicles":[{"id":4,"type":"car"}]}' })
    }

    assert.deepEqual(await api.vehicles(101), [{ id: 4, type: 'car' }])
    assert.equal(requestUrl, '/api/vehicles/101')
  })

  it('loads pending vehicle requests', async () => {
    let requestUrl
    globalThis.fetch = async (url) => {
      requestUrl = url
      return createResponse({ body: '{"requests":[{"id":9,"type":"motorbike"}]}' })
    }

    assert.deepEqual(await api.vehicleRequests(), [{ id: 9, type: 'motorbike' }])
    assert.equal(requestUrl, '/api/vehicle/requests')
  })

  it('submits a vehicle registration request with the backend field names', async () => {
    let requestUrl
    let requestOptions
    const payload = {
      apartment: 101,
      type: 'motorbike',
      'license-plate': '29A-123.45',
      brand: 'Honda',
      'manufactured-year': 2024,
    }
    globalThis.fetch = async (url, options) => {
      requestUrl = url
      requestOptions = options
      return createResponse({ status: 204 })
    }

    await api.requestVehicleAddition(payload)

    assert.equal(requestUrl, '/api/vehicle/request/new')
    assert.equal(requestOptions.method, 'POST')
    assert.equal(requestOptions.body, JSON.stringify(payload))
  })

  it('uses the approval endpoint to approve or delete a vehicle', async () => {
    let requestUrl
    let requestOptions
    globalThis.fetch = async (url, options) => {
      requestUrl = url
      requestOptions = options
      return createResponse({ status: 204 })
    }

    await api.approveVehicle({ id: 13, approve: false })

    assert.equal(requestUrl, '/api/vehicle/request/approve')
    assert.equal(requestOptions.method, 'POST')
    assert.equal(requestOptions.body, '{"id":13,"approve":false}')
  })

})
