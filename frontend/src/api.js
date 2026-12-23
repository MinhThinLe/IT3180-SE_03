const API_ROOT = '/api'

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

async function readPayload(response) {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }
  return text
}

export async function apiRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const hasBody = body !== undefined && body !== null
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  let response
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json, text/plain;q=0.9',
        ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      ...(hasBody ? { body: isFormData ? body : JSON.stringify(body) } : {}),
    })
  } catch (error) {
    throw new ApiError('Không thể kết nối đến máy chủ. Hãy kiểm tra backend và thử lại.', 0, error)
  }

  const payload = await readPayload(response)
  if (!response.ok) {
    const fallback = {
      400: 'Dữ liệu gửi lên không hợp lệ.',
      401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      403: 'Tài khoản không có quyền thực hiện thao tác này.',
      404: 'Không tìm thấy dữ liệu yêu cầu.',
      409: 'Tên đăng nhập hoặc dữ liệu đã tồn tại.',
    }
    const message =
      typeof payload === 'string' && payload.trim()
        ? payload.trim()
        : payload?.message ||
          payload?.error?.message ||
          fallback[response.status] ||
          `Yêu cầu thất bại (${response.status}).`
    if (response.status === 401) window.dispatchEvent(new Event('bluemoon:unauthorized'))
    throw new ApiError(message, response.status, payload)
  }
  return payload
}

function encodeBasic(username, password) {
  const bytes = new TextEncoder().encode(`${username}:${password}`)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export const api = {
  login(username, password) {
    // The current backend authenticates from the Authorization header on the /api prefix.
    // Using /api (without a deeper path) also gives the session cookie the root path,
    // matching the Path=/ cookie used by the backend logout handler.
    return apiRequest('', {
      method: 'POST',
      headers: { Authorization: `Basic ${encodeBasic(username, password)}` },
    })
  },
  role: () => apiRequest('/role'),
  currentUsername: () =>
    apiRequest('/username').then((data) => String(data?.username || '').trim()),
  roles: () => apiRequest('/roles').then((data) => data?.roles || []),
  logout: () => apiRequest('/logout', { method: 'POST' }),
  apartments: (floor) =>
    apiRequest(`/apartments/${Number(floor)}`).then((data) => data?.apartments || []),
  apartmentFees: (apartmentId) =>
    apiRequest(`/apartment/${Number(apartmentId)}/fee`).then((data) => data?.fees || []),
  feeStatus: () => apiRequest('/fee/status').then((data) => data?.fees || []),
  deleteFee: (name) => apiRequest('/fee/delete', { method: 'DELETE', body: { name } }),
  bulkCreateFees: (formData) => apiRequest('/fee/bulk', { method: 'POST', body: formData }),
  apartmentInfo: (apartmentId) => apiRequest(`/apartment/${Number(apartmentId)}/info`),
  residentInfo: (residentId) => apiRequest(`/resident/${Number(residentId)}/info`),
  createResident: (payload) => apiRequest('/resident/new', { method: 'POST', body: payload }),
  editResident: (payload) => apiRequest('/resident/edit', { method: 'POST', body: payload }),
  deleteResident: (id) => apiRequest('/resident/delete', { method: 'DELETE', body: { id } }),
  createFee: (payload) => apiRequest('/fee/new', { method: 'POST', body: payload }),
  updateFeeStatus: ({ name, apartmentId, paid }) =>
    apiRequest('/fee/edit', {
      method: 'POST',
      body: { name, 'apartment-id': Number(apartmentId), paid: Boolean(paid) },
    }),
  users: (filters = {}) => {
    const body = {}
    if (filters.username) body.username = filters.username
    if (filters.displayName) body['display-name'] = filters.displayName
    if (filters.role) body.role = filters.role
    return apiRequest('/users', { method: 'POST', body }).then((data) => data?.users || [])
  },
  createUser: (payload) => apiRequest('/user/new', { method: 'POST', body: payload }),
  editUser: (payload) => apiRequest('/user/edit', { method: 'POST', body: payload }),
  deleteUser: (username) => apiRequest('/user/delete', { method: 'DELETE', body: { username } }),
  vehicles: (apartmentId) =>
    apiRequest(`/vehicles/${Number(apartmentId)}`).then((data) => data?.vehicles || []),
  vehicleRequests: () => apiRequest('/vehicle/requests').then((data) => data?.requests || []),
  requestVehicleAddition: (payload) =>
    apiRequest('/vehicle/request/new', { method: 'POST', body: payload }),
  approveVehicle: ({ id, approve }) =>
    apiRequest('/vehicle/request/approve', {
      method: 'POST',
      body: { id: Number(id), approve: Boolean(approve) },
    }),
}
