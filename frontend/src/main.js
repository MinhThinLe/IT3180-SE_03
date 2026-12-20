import { api, ApiError } from './api.js'
import { filterFees, summarizeFees } from './fee-summary.js'
import { createFocusManager } from './focus.js'

const TOTAL_FLOORS = 30
const SESSION_USERNAME_KEY = 'bluemoon.session.username'
const appRoot = document.querySelector('#app')
const focusManager = createFocusManager(appRoot)

const state = {
  role: null,
  username: '',
  showAccountModal: false,
  profileLoading: false,
  profileError: '',
  profileEditMode: '',
  profileFormError: '',
  profileFormBusy: false,
  page: 'overview',
  loading: false,
  pageError: '',
  toast: null,
  mobileNavOpen: false,
  dashboard: { users: [], apartments: [], loaded: false, partialErrors: 0 },
  overviewMetricsLoading: false,
  overviewFeeStatusError: '',
  overviewAmountError: '',
  overviewVehicleRequestsError: '',
  overviewRemainingAmount: null,
  overviewVoluntaryRate: null,
  overviewVoluntaryPaid: 0,
  overviewVoluntaryTotal: 0,
  overviewPendingVehicleCount: null,
  floors: new Map(),
  selectedFloor: 1,
  selectedApartmentId: null,
  apartmentFees: [],
  apartmentFeesError: '',
  selectedFeeNames: new Set(),
  feeFormCsvFile: null,
  vehicles: [],
  vehiclesLoading: false,
  vehiclesError: '',
  vehicleRequests: [],
  vehicleRequestsLoading: false,
  vehicleRequestsError: '',
  activeApartmentTab: 'residents',
  showVehicleForm: false,
  vehicleFormBusy: false,
  vehicleFormError: '',
  residentApartment: null,
  residentApartmentError: '',
  residentApartmentLoading: false,
  apartmentResidents: [],
  apartmentResidentsLoading: false,
  apartmentResidentsError: '',
  householdResidents: [],
  householdResidentsLoading: false,
  householdResidentsError: '',
  apartmentResidentsToken: 0,
  householdResidentsToken: 0,
  selectedResident: null,
  showCreateResident: false,
  showEditResident: false,
  editingResidentId: null,
  residentFormBusy: false,
  residentFormError: '',
  residentFormDraft: {
    name: '',
    gender: '0',
    dateOfBirth: '',
    movedIn: localDateInput(),
    citizenId: '',
    relation: 'owner',
    apartmentId: null,
  },
  feesLoading: false,
  feeStatus: [],
  feeStatusLoading: false,
  feeStatusError: '',
  feeStatusQuery: '',
  feeStatusDetail: null,
  roles: [],
  users: [],
  userFilters: { username: '', displayName: '', role: '' },
  usersLoading: false,
  selectedApartmentIds: new Set(),
  feeFormScope: 'all',
  feeFormFloor: 1,
  formBusy: false,
  actionBusy: '',
  showCreateUser: false,
  editingUser: null,
  userEditFormError: '',
  userEditFormBusy: false,
  createUserRole: '',
  createUserBelongsTo: '',
  userFormError: '',
  feeFormError: '',
  feeFormDraft: {
    name: '',
    amount: '',
    dueOn: localDateInput(new Date(Date.now() + 7 * 86400000)),
    optional: false,
    bulk: false,
  },
}

const ROLE_INFO = {
  admin: { label: 'Quản trị viên', short: 'Quản trị', initials: 'AD' },
  accountant: { label: 'Kế toán', short: 'Kế toán', initials: 'KT' },
  resident: { label: 'Cư dân', short: 'Cư dân', initials: 'CU' },
}

const NAVIGATION = {
  admin: [
    { id: 'overview', label: 'Tổng quan', icon: 'grid' },
    { id: 'fees', label: 'Khoản thu', icon: 'receipt' },
    { id: 'apartments', label: 'Căn hộ', icon: 'building' },
    { id: 'vehicle-requests', label: 'Phương tiện', icon: 'car' },
    { id: 'users', label: 'Tài khoản', icon: 'users' },
  ],
  accountant: [
    { id: 'overview', label: 'Tổng quan', icon: 'grid' },
    { id: 'fee-types', label: 'Khoản thu', icon: 'chart' },
    { id: 'ledger', label: 'Sổ thu', icon: 'receipt' },
  ],
  resident: [
    { id: 'overview', label: 'Tổng quan', icon: 'grid' },
    { id: 'my-apartment', label: 'Căn hộ', icon: 'building' },
  ],
}

const TITLES = {
  overview: 'Tổng quan',
  fees: 'Quản lý khoản thu',
  apartments: 'Căn hộ',
  'vehicle-requests': 'Xét duyệt phương tiện',
  ledger: 'Sổ thu',
  'fee-types': 'Khoản thu',
  users: 'Tài khoản',
  'my-apartment': 'Căn hộ của tôi',
}

const ICONS = {
  moon: '<path d="M20.3 14.2A8.4 8.4 0 0 1 9.8 3.7 8.5 8.5 0 1 0 20.3 14.2Z"/><path d="M16 3v4M14 5h4"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  receipt:
    '<path d="M7 3.5h10a2 2 0 0 1 2 2v15l-3-1.8-3 1.8-3-1.8-3 1.8v-15a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  building:
    '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
  users:
    '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.6-3.38M16.4 4.7a3.5 3.5 0 0 1 0 6.6"/>',
  chart: '<path d="M4 19.5h16M6.5 16V10M12 16V5M17.5 16v-8"/>',
  logout:
    '<path d="M10 17l5-5-5-5M15 12H3.5"/><path d="M12 4h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/>',
  refresh:
    '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2"/>',
  check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 10h17"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  shield: '<path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M16 14h2"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z"/>',
  car: '<path d="m5 17-1 0a1 1 0 0 1-1-1v-3l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 8l2 5v3a1 1 0 0 1-1 1h-1"/><path d="M7 17h10M6 13h12M7 17a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM17 17a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  alert: '<path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4M12 16h.01"/>',
}

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.info}</svg>`
}

function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )
}

function money(value) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function dateLabel(unixSeconds) {
  if (!unixSeconds) return '—'
  const date = new Date(Number(unixSeconds) * 1000)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

function localDateInput(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function dateInputToUnix(value) {
  const raw = String(value || '').trim()
  if (!raw) return null
  const timestamp = Math.floor(new Date(`${raw}T00:00:00`).getTime() / 1000)
  return Number.isFinite(timestamp) ? timestamp : null
}

function genderLabel(value) {
  const gender = Number(value)
  if (gender === 0) return 'Nam'
  if (gender === 1) return 'Nữ'
  return '—'
}

const RESIDENT_RELATIONS = [
  { value: 'owner', label: 'Chủ hộ' },
  { value: 'spouse', label: 'Vợ/Chồng' },
  { value: 'child', label: 'Con' },
  { value: 'grandchild', label: 'Cháu' },
  { value: 'parent', label: 'Cha/Mẹ' },
  { value: 'grandparent', label: 'Ông/Bà' },
  { value: 'relative', label: 'Họ hàng' },
  { value: 'acquaintance', label: 'Người quen' },
]

function dateInputFromUnix(unixSeconds) {
  const value = Number(unixSeconds)
  if (!Number.isFinite(value) || value <= 0) return ''
  return localDateInput(new Date(value * 1000))
}

function emptyResidentDraft(apartmentId = null, relation = 'owner') {
  return {
    name: '',
    gender: '0',
    dateOfBirth: '',
    movedIn: localDateInput(),
    citizenId: '',
    relation,
    apartmentId: apartmentId === null ? null : Number(apartmentId),
  }
}

function residentDraftFrom(resident) {
  return {
    name: String(resident?.name || ''),
    gender: Number(resident?.gender) === 1 ? '1' : '0',
    dateOfBirth: dateInputFromUnix(resident?.['date-of-birth']),
    movedIn: dateInputFromUnix(resident?.['moved-in']),
    citizenId: String(resident?.['citizen-id'] || ''),
    relation: String(resident?.relation || 'owner').toLowerCase(),
    apartmentId:
      state.page === 'my-apartment'
        ? (state.residentApartment?.id ?? null)
        : state.selectedApartmentId,
  }
}

function updateResidentDraft(target) {
  const fields = {
    residentName: 'name',
    residentDob: 'dateOfBirth',
    residentMovedIn: 'movedIn',
    residentCitizenId: 'citizenId',
    residentRelation: 'relation',
  }
  if (fields[target.name]) state.residentFormDraft[fields[target.name]] = target.value
  if (target.name === 'residentGender') state.residentFormDraft.gender = target.value
}

function currentResidentList() {
  return state.page === 'my-apartment' ? state.householdResidents : state.apartmentResidents
}

function residentRelationLabel(resident) {
  const key = String(resident?.relation || '').toLowerCase()
  return RESIDENT_RELATIONS.find((item) => item.value === key)?.label || '—'
}

function residentRelationOptions(selected) {
  const options = RESIDENT_RELATIONS.map(
    (item) =>
      `<option value="${item.value}" ${item.value === selected ? 'selected' : ''}>${item.label}</option>`,
  ).join('')
  return selected ? options : `<option value="" selected>Chọn quan hệ</option>${options}`
}

async function fetchResidentDetails(ids) {
  const results = await Promise.allSettled(ids.map((id) => api.residentInfo(id)))
  const residents = []
  const failures = []
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      residents.push({ ...result.value, id: Number(ids[index]) })
    } else {
      failures.push(Number(ids[index]))
    }
  })
  residents.sort((left, right) => Number(left.id) - Number(right.id))
  return { residents, failures }
}

function currentRoleInfo() {
  return ROLE_INFO[state.role] || { label: 'Tài khoản', short: 'Tài khoản', initials: 'BM' }
}

function readStoredUsername() {
  try {
    return String(window.sessionStorage.getItem(SESSION_USERNAME_KEY) || '').trim()
  } catch {
    return ''
  }
}

function storeSessionUsername(username) {
  try {
    const value = String(username || '').trim()
    if (value) {
      window.sessionStorage.setItem(SESSION_USERNAME_KEY, value)
    } else {
      window.sessionStorage.removeItem(SESSION_USERNAME_KEY)
    }
  } catch {
    // The app can still run when browser storage is unavailable.
  }
}

function showToast(message, kind = 'success') {
  state.toast = { message, kind }
  render()
  window.clearTimeout(showToast.timer)
  showToast.timer = window.setTimeout(() => {
    state.toast = null
    render()
  }, 3800)
}

function setPage(page) {
  state.page = page
  state.pageError = ''
  state.mobileNavOpen = false
  state.selectedResident = null
  state.feeStatusDetail = null
  state.showCreateResident = false
  state.showEditResident = false
  state.editingResidentId = null
  state.residentFormError = ''
  if (page === 'my-apartment') state.activeApartmentTab = 'residents'
  render()
  if (page === 'overview') loadDashboard()
  if (page === 'fees') {
    loadFeeManagement()
    loadFeeStatus()
  }
  if (page === 'fee-types') loadFeeStatus()
  if (page === 'apartments' || page === 'ledger') loadSelectedFloor()
  if (page === 'vehicle-requests' && state.role === 'admin') loadVehicleRequests()
  if (page === 'users') loadUsers()
  if (page === 'my-apartment') loadResidentApartment()
}

async function loadSession() {
  try {
    const session = await api.role()
    const role = String(session?.role || '').toLowerCase()
    if (!['admin', 'accountant', 'resident'].includes(role)) {
      await api.logout().catch(() => {})
      renderLogin('Tài khoản này chưa được hỗ trợ trên giao diện quản trị Bluemoon.')
      return
    }
    state.role = role
    const sessionUsername = String(session?.username || '').trim()
    state.username = sessionUsername || readStoredUsername()
    if (sessionUsername) storeSessionUsername(sessionUsername)
    state.page = 'overview'
    render()
    loadDashboard()
  } catch {
    state.role = null
    renderLogin()
  }
}

function renderLogin(errorMessage = '') {
  const focusSnapshot = focusManager.capture()
  state.role = null
  state.username = ''
  storeSessionUsername('')
  appRoot.innerHTML = `
    <main class="login-screen">
      <section class="login-card" aria-labelledby="login-heading">
        <div class="login-brand">
          <div class="brand-mark">${icon('moon', 28)}</div>
          <div><strong>Bluemoon</strong><span>Cổng quản lý chung cư</span></div>
        </div>
        <div class="login-intro">
          <h1 id="login-heading">Đăng nhập Bluemoon</h1>
          <p>Truy cập thông tin căn hộ và công việc quản lý chung cư</p>
        </div>
        ${errorMessage ? `<div class="alert alert-error" role="alert">${icon('alert', 18)}<span>${esc(errorMessage)}</span></div>` : ''}
        <form id="login-form" class="form-stack">
          <label class="field"><span>Tên đăng nhập</span><input name="username" type="text" autocomplete="username" required autofocus></label>
          <label class="field"><span>Mật khẩu</span><input name="password" type="password" autocomplete="current-password" required></label>
          <button class="button button-primary button-large button-block" type="submit">Đăng nhập</button>
        </form>
      </section>
    </main>`
  document.querySelector('#login-form')?.addEventListener('submit', handleLogin)
  focusManager.restore(focusSnapshot)
}

function sessionCookieToken() {
  const match = document.cookie.match(/(?:^|;\s*)Session-Token=([^;]+)/)
  return match ? match[1] : ''
}

// Older builds could leave a second `Session-Token` cookie scoped to `/api`.
// Browsers send the more specific cookie first, so a stale Kế toán/Cư dân token
// could shadow the current Admin session on /api requests. Drop those copies and
// keep a single canonical root-scoped cookie.
function clearLegacySessionCookies() {
  const token = sessionCookieToken()
  const legacyPaths = [
    '/api',
    '/api/',
    '/api/role',
    '/api/roles',
    '/api/logout',
    '/api/users',
    '/api/user',
    '/api/apartment',
    '/api/apartments',
    '/api/resident',
    '/api/fee',
    '/api/vehicle',
    '/api/vehicles',
  ]
  for (const path of legacyPaths) {
    document.cookie = `Session-Token=; Max-Age=0; Path=${path}`
  }
  if (token) document.cookie = `Session-Token=${token}; Path=/; SameSite=Lax`
}

async function handleLogin(event) {
  event.preventDefault()
  const form = event.currentTarget
  const submit = form.querySelector('button[type="submit"]')
  const username = new FormData(form).get('username')?.toString().trim() || ''
  const password = new FormData(form).get('password')?.toString() || ''
  if (!username || !password) return
  submit.disabled = true
  submit.innerHTML = '<span class="spinner spinner-light"></span> Đang xác thực…'
  try {
    await api.login(username, password)
    clearLegacySessionCookies()
    const session = await api.role()
    const role = String(session?.role || '').toLowerCase()
    if (!['admin', 'accountant', 'resident'].includes(role)) {
      await api.logout().catch(() => {})
      renderLogin(
        'Tài khoản này chưa có giao diện quản trị. Vui lòng sử dụng tài khoản Admin, Kế toán hoặc Cư dân.',
      )
      return
    }
    state.username = username
    storeSessionUsername(username)
    state.role = role
    state.page = 'overview'
    state.floors.clear()
    state.dashboard = { users: [], apartments: [], loaded: false, partialErrors: 0 }
    state.apartmentResidents = []
    state.householdResidents = []
    state.apartmentFees = []
    state.vehicles = []
    state.vehicleRequests = []
    state.activeApartmentTab = 'residents'
    state.showVehicleForm = false
    state.residentApartment = null
    state.residentApartmentError = ''
    state.selectedApartmentId = null
    state.selectedResident = null
    state.showCreateResident = false
    state.showEditResident = false
    state.editingResidentId = null
    render()
    loadDashboard()
  } catch (error) {
    renderLogin(
      error instanceof ApiError && error.status === 403
        ? 'Tên đăng nhập hoặc mật khẩu không đúng.'
        : error.message,
    )
  }
}

async function loadAccountProfile() {
  state.profileLoading = true
  state.profileError = ''
  render()

  try {
    const current = await api.currentUsername()
    const username = current || state.username || readStoredUsername()
    if (!username) {
      throw new Error('Không xác định được tên đăng nhập của phiên hiện tại.')
    }

    state.username = username
    storeSessionUsername(username)
  } catch (error) {
    state.profileError = error.message
  } finally {
    state.profileLoading = false
    if (state.showAccountModal && state.role) render()
  }
}

function renderAccountModal() {
  if (!state.showAccountModal) return ''
  let editor = ''

  if (state.profileEditMode === 'password') {
    editor = `<form id="profile-password-form" class="form-stack profile-editor">
      <label class="field"><span>Mật khẩu mới <em>*</em></span><input name="newPassword" type="password" autocomplete="new-password" minlength="6" placeholder="Nhập mật khẩu mới" required autofocus></label>
      <label class="field"><span>Xác nhận mật khẩu mới <em>*</em></span><input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" placeholder="Nhập lại mật khẩu mới" required></label>
      <p class="profile-form-hint">Sau khi đổi mật khẩu, phiên đăng nhập hiện tại sẽ bị thu hồi. Bạn cần đăng nhập lại bằng mật khẩu mới.</p>
      ${state.profileFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.profileFormError)}</span></div>` : ''}
      <div class="modal-actions"><button class="button button-secondary" type="button" data-action="cancel-profile-edit">Hủy</button><button class="button button-primary" type="submit" ${state.profileFormBusy ? 'disabled' : ''}>${state.profileFormBusy ? 'Đang cập nhật…' : 'Đổi mật khẩu'}</button></div>
    </form>`
  }

  return `<div class="modal-backdrop profile-modal-backdrop" data-action="close-account-modal">
    <section class="modal-card profile-modal-card" role="dialog" aria-modal="true" aria-labelledby="account-modal-title" data-modal-content>
      <div class="modal-heading">
        <h2 id="account-modal-title">Thông tin tài khoản</h2>
        <button class="icon-button" type="button" data-action="close-account-modal" aria-label="Đóng">${icon('close', 19)}</button>
      </div>
      <div class="profile-identity profile-role-identity">
        <span class="avatar profile-avatar">${esc(currentRoleInfo().initials)}</span>
        <div class="profile-identity-copy"><strong>${esc(state.username || currentRoleInfo().label)}</strong><span>${esc(currentRoleInfo().label)}</span></div>
      </div>
      ${state.profileLoading ? `<div class="profile-loading"><span class="spinner"></span> Đang tải thông tin tài khoản…</div>` : ''}
      ${state.profileError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.profileError)}</span></div>` : ''}
      <div class="profile-action-grid profile-action-grid-single">
        <button class="button button-secondary" type="button" data-action="edit-profile-password">${icon('shield', 16)} Đổi mật khẩu</button>
      </div>
      ${editor}
      <div class="profile-logout-divider"></div>
      <button class="button button-quiet-danger profile-logout-button" type="button" data-action="logout">${icon('logout', 17)} Đăng xuất</button>
    </section>
  </div>`
}

function renderShell() {
  const focusSnapshot = focusManager.capture()
  const csvInput = document.querySelector('#create-fee-form input[type="file"]')
  const roleInfo = currentRoleInfo()
  const navItems = NAVIGATION[state.role] || []
  const title = TITLES[state.page] || TITLES.overview
  const pageContent = renderCurrentPage()

  appRoot.innerHTML = `
    <div class="app-shell ${state.mobileNavOpen ? 'nav-open' : ''}">
      <div class="mobile-scrim" data-action="close-nav"></div>
      <aside class="sidebar" aria-label="Điều hướng chính">
        <a class="brand" href="#overview" data-page="overview" aria-label="Bluemoon - Tổng quan">
          <span class="brand-mark">${icon('moon', 27)}</span>
          <span class="brand-copy"><strong>bluemoon</strong><small>Quản lý chung cư</small></span>
        </a>
        <nav class="side-nav">
          <span class="nav-caption">Điều hướng</span>
          ${navItems.map((item) => `<button class="nav-item ${state.page === item.id ? 'active' : ''}" type="button" data-page="${item.id}" ${state.page === item.id ? 'aria-current="page"' : ''}><span class="nav-icon">${icon(item.icon, 19)}</span><span>${esc(item.label)}</span>${state.page === item.id ? '<span class="nav-active-dot"></span>' : ''}</button>`).join('')}
        </nav>
        <div class="sidebar-footer-card" aria-label="Thông tin ứng dụng">
          <span class="sidebar-footer-mark">${icon('moon', 17)}</span>
          <span class="sidebar-footer-copy"><strong>Bluemoon Portal</strong><small>Phiên bản 1.0.0</small></span>
        </div>
      </aside>
      <div class="main-column">
        <header class="topbar">
          <button class="icon-button mobile-menu-button" type="button" data-action="toggle-nav" aria-label="Mở điều hướng">${icon('grid', 20)}</button>
          <div class="breadcrumbs">
            <button style="border: none; background: transparent;" data-page="overview"><strong>Bluemoon</strong></button>
            ${
              title === 'Tổng quan'
                ? ''
                : `
                    <span> ${icon('chevron', 14)} </span>
                    <strong>${esc(title)}</strong>`
            }
          </div>
          <div class="topbar-right">
            <button class="user-chip user-chip-button" type="button" data-action="open-account-modal" aria-haspopup="dialog" aria-label="Mở thông tin">
              <span class="avatar">${esc(roleInfo.initials)}</span>
              <span class="user-chip-copy"><strong>${esc(state.username || roleInfo.label)}</strong></span>
            </button>
          </div>
        </header>
        <main class="page-main ${['fees', 'fee-types'].includes(state.page) ? 'fees-workspace' : ''}" id="main-content">
          <div class="page-heading"><h1>${esc(title)}</h1></div>
          ${state.pageError ? `<div class="alert alert-error page-alert">${icon('alert', 18)}<span>${esc(state.pageError)}</span><button class="text-button" data-action="retry-page">Thử lại</button></div>` : ''}
          ${pageContent}
        </main>
      </div>
      ${state.showCreateResident ? renderResidentFormModal() : ''}
      ${state.showEditResident ? renderResidentFormModal({ editing: true }) : ''}
      ${state.showVehicleForm ? renderVehicleFormModal() : ''}
      ${state.selectedResident ? renderResidentDetailModal() : ''}
      ${state.feeStatusDetail ? renderFeeStatusModal() : ''}
      ${renderAccountModal()}
      ${state.toast ? `<div class="toast toast-${state.toast.kind}" role="status">${icon(state.toast.kind === 'error' ? 'alert' : 'check', 18)}<span>${esc(state.toast.message)}</span><button type="button" data-action="dismiss-toast" aria-label="Đóng">${icon('close', 16)}</button></div>` : ''}
    </div>`
  // Keep the actual file control through shell updates, so browser validation and
  // the displayed file still agree after filtering, loading or opening a modal.
  if (state.page === 'fees' && state.feeFormDraft.bulk && state.feeFormCsvFile && csvInput) {
    const replacement = document.querySelector('#create-fee-form input[type="file"]')
    if (replacement) replacement.replaceWith(csvInput)
  }
  focusManager.restore(focusSnapshot)
}

function renderCurrentPage() {
  if (state.page === 'overview') return renderOverview()
  if (state.page === 'fees') return renderFeesPage()
  if (state.page === 'fee-types') return renderFeeTypesPage()
  if (state.page === 'apartments') return renderApartmentsPage(false)
  if (state.page === 'vehicle-requests' && state.role === 'admin')
    return renderVehicleRequestsPage()
  if (state.page === 'ledger') return renderApartmentsPage(true)
  if (state.page === 'users') return renderUsersPage()
  if (state.page === 'my-apartment') return renderMyApartmentPage()
  return renderOverview()
}

function renderOverviewInsightPanel() {
  const isAdmin = state.role === 'admin'
  const loading = state.overviewMetricsLoading
  const remainingAmount = loading
    ? '…'
    : state.overviewRemainingAmount === null
      ? '—'
      : money(state.overviewRemainingAmount)
  const remainingNote = state.overviewFeeStatusError
    ? 'Không tải được trạng thái thu phí.'
    : state.overviewAmountError
      ? 'Không thể tải đủ chi tiết để tính số tiền.'
      : `Các khoản bắt buộc có hạn nộp trong tháng này.`
  const voluntaryRate = loading
    ? '…'
    : state.overviewVoluntaryRate === null
      ? '—'
      : `${state.overviewVoluntaryRate}%`
  const voluntaryNote = state.overviewFeeStatusError
    ? 'Không tải được trạng thái thu phí.'
    : state.overviewVoluntaryTotal
      ? `${state.overviewVoluntaryPaid.toLocaleString('vi-VN')}/${state.overviewVoluntaryTotal.toLocaleString('vi-VN')} lượt đóng góp đã được ghi nhận.`
      : 'Chưa có khoản đóng góp tự nguyện được ghi nhận.'
  const pendingVehicles = loading
    ? '…'
    : state.overviewPendingVehicleCount === null
      ? '—'
      : state.overviewPendingVehicleCount
  const pendingVehiclesNote = state.overviewVehicleRequestsError
    ? 'Không tải được danh sách yêu cầu phương tiện.'
    : 'Yêu cầu đăng ký đang chờ xử lý.'

  return `<section class="panel dashboard-panel"><div class="panel-heading"><h2>${isAdmin ? 'Chỉ số vận hành' : 'Tình hình thu phí'}</h2></div><div class="dashboard-insight-list insights-${state.role}">
    ${metricCard('Còn cần thu', remainingAmount, remainingNote, 'wallet', 'amber')}
    ${metricCard('Tỷ lệ lượt đóng góp tự nguyện', voluntaryRate, voluntaryNote, 'chart', 'green')}
    ${isAdmin ? metricCard('Phương tiện chờ duyệt', pendingVehicles, pendingVehiclesNote, 'car', 'violet') : ''}
  </div></section>`
}

function renderOverview() {
  if (state.loading && !state.dashboard.loaded)
    return loadingBlock('Đang tổng hợp dữ liệu hệ thống…')
  if (state.role === 'resident') {
    const apartment = state.residentApartment
    return `
      <section class="panel dashboard-panel">
          ${state.residentApartmentLoading ? loadingBlock('Đang tải thông tin căn hộ…') : state.residentApartmentError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.residentApartmentError)}</span></div>` : apartment ? `<div class="metric-grid metrics-pair"><article class="metric-card"><div class="metric-card-top"><span>Mã căn hộ</span><span class="metric-icon metric-blue">${icon('building', 20)}</span></div><strong class="metric-value">${esc(apartment.id)}</strong><p>Căn hộ được liên kết với tài khoản</p></article><article class="metric-card"><div class="metric-card-top"><span>Diện tích</span><span class="metric-icon metric-green">${icon('home', 20)}</span></div><strong class="metric-value">${Number(apartment.area || 0).toLocaleString('vi-VN')} m²</strong><p>${esc(apartment.type || apartment['type-name'] || 'Căn hộ')}</p></article></div>` : '<div class="empty-state"><strong>Chưa có thông tin căn hộ</strong><p>Tài khoản hiện chưa được liên kết với hồ sơ cư dân.</p></div>'}
      </section>`
  }
  const apartments = state.dashboard.apartments
  const users = state.dashboard.users
  const accountCount = users.length
  const roleCounts = users.reduce((counts, item) => {
    const role = String(item.role || '').toLowerCase()
    counts[role] = (counts[role] || 0) + 1
    return counts
  }, {})
  const floorCount = new Set(apartments.map((item) => Math.floor(Number(item.id) / 100))).size
  const pending = state.dashboard.partialErrors
  return `
    <section class="metric-grid" aria-label="Chỉ số hệ thống">
      ${metricCard('Số căn hộ', apartments.length, 'Căn hộ đã được khai báo.', 'building', 'blue')}
      ${state.role === 'admin' ? metricCard('Tài khoản', accountCount, `${roleCounts.admin || 0} quản trị · ${roleCounts.accountant || 0} kế toán · ${roleCounts.resident || 0} cư dân.`, 'users', 'violet') : metricCard('Khoản thu tra cứu', '—', 'Xem dữ liệu theo từng căn hộ', 'receipt', 'green')}
      ${metricCard('Tầng có dữ liệu', floorCount, `Trên ${TOTAL_FLOORS} tầng được cấu hình`, 'chart', 'amber')}
    </section>
    ${renderOverviewInsightPanel()}
    <section class="panel floor-summary"><div class="panel-heading"><div><h2>Tổng quan theo tầng</h2><p>Số căn hộ được ghi nhận ở từng tầng</p></div><button class="button button-secondary button-small" data-page="${state.role === 'accountant' ? 'ledger' : 'apartments'}">Xem danh sách ${icon('chevron', 15)}</button></div><div class="floor-bars">${
      Array.from({ length: TOTAL_FLOORS }, (_, index) => index + 1)
        .filter((floor) => state.floors.has(floor) && state.floors.get(floor).length)
        .map((floor) => {
          const count = state.floors.get(floor).length
          const max = Math.max(1, ...Array.from(state.floors.values()).map((items) => items.length))
          return `<button class="floor-bar-item" data-action="jump-floor" data-floor="${floor}" title="Tầng ${floor}: ${count} căn hộ"><span class="floor-bar-count">${count}</span><span class="floor-bar-track"><span style="height:${Math.max(8, (count / max) * 100)}%"></span></span><span class="floor-bar-label"><span>Tầng</span><strong>${floor}</strong></span></button>`
        })
        .join('') ||
      '<div class="empty-state compact-empty"><span class="empty-icon">' +
        icon('building', 22) +
        '</span><strong>Chưa có dữ liệu căn hộ</strong><p>Liên hệ ban quản lý để cập nhật danh sách căn hộ.</p></div>'
    }</div></section>
    ${pending ? `<div class="alert alert-warning">${icon('info', 18)}<span>Một số tầng chưa tải được dữ liệu (${pending} yêu cầu lỗi). Bạn có thể thử tải lại trang tổng quan.</span></div>` : ''}`
}

function metricCard(label, value, note, iconName, tone) {
  return `<article class="metric-card"><div class="metric-card-top"><span>${esc(label)}</span><span class="metric-icon metric-${tone}">${icon(iconName, 20)}</span></div><strong class="metric-value">${typeof value === 'number' ? value.toLocaleString('vi-VN') : esc(value)}</strong><p>${esc(note)}</p></article>`
}

function loadingBlock(message) {
  return `<div class="loading-panel"><span class="spinner"></span><strong>${esc(message)}</strong></div>`
}

function feeStatusView() {
  const fees = state.feeStatus
  const filteredFees = filterFees(fees, state.feeStatusQuery)
  const summary = summarizeFees(fees)
  return {
    fees,
    filteredFees,
    totalPaid: summary.paid,
    totalUnpaid: summary.unpaid,
    collectedPercent: summary.percent,
  }
}

function feeStatusMetrics(fees, totalPaid, totalUnpaid, collectedPercent) {
  const unavailable = state.feeStatusLoading || Boolean(state.feeStatusError)
  const value = (number) => (unavailable ? '—' : number.toLocaleString('vi-VN'))
  const note = state.feeStatusLoading
    ? 'Đang tải dữ liệu'
    : state.feeStatusError
      ? 'Chưa tải được dữ liệu'
      : null
  return `<section class="fee-metrics" aria-label="Tổng quan tất cả khoản thu" aria-busy="${state.feeStatusLoading}">
    <article class="fee-stat"><span>Khoản thu đang theo dõi</span><strong>${value(fees.length)}</strong><p>${note || 'Tất cả khoản thu trong hệ thống'}</p></article>
    <article class="fee-stat"><span>Lượt đã thu</span><strong>${value(totalPaid)}</strong><p>${note || (collectedPercent === null ? 'Chưa có lượt cần thu' : collectedPercent + '% trên ' + (totalPaid + totalUnpaid).toLocaleString('vi-VN') + ' lượt cần thu')}</p></article>
    <article class="fee-stat"><span>Lượt chưa thu</span><strong>${value(totalUnpaid)}</strong><p>${note || 'Mỗi lượt là một khoản thu của một căn hộ'}</p></article>
  </section>`
}

function renderFeesPage() {
  const floors = optionsFloor(state.feeFormFloor)
  const apartmentList = state.floors.get(Number(state.feeFormFloor)) || []
  const { fees, filteredFees, totalPaid, totalUnpaid, collectedPercent } = feeStatusView()
  const bulkFee = Boolean(state.feeFormDraft.bulk)
  return `
    ${feeStatusMetrics(fees, totalPaid, totalUnpaid, collectedPercent)}
    <div class="content-grid content-grid-fees">
      <section class="panel form-panel"><div class="panel-heading"><div><h2>Tạo khoản thu</h2><p>Thiết lập số tiền, hạn nộp và căn hộ áp dụng</p></div></div>
        ${state.feeFormError ? `<div id="fee-form-error" class="alert alert-error" role="alert">${icon('alert', 17)}<span>${esc(state.feeFormError)}</span></div>` : ''}
        <form id="create-fee-form" class="form-stack"><fieldset class="fee-fields" ${state.formBusy ? 'disabled' : ''}><legend class="sr-only">Thông tin khoản thu mới</legend>
          <label class="field"><span>Tên khoản thu <em>*</em></span><input name="name" type="text" maxlength="100" placeholder="Ví dụ: Phí quản lý tháng 12/2026" value="${esc(state.feeFormDraft.name)}" required></label>
          <fieldset class="fee-mode-fieldset"><legend>Cách nhập số tiền</legend><div class="segmented fee-entry-mode">
            <label><input type="radio" name="feeMode" value="amount" ${!bulkFee ? 'checked' : ''}><span>Nhập số tiền</span></label>
            <label><input type="radio" name="feeMode" value="csv" ${bulkFee ? 'checked' : ''}><span>Nhập từ CSV</span></label>
          </div></fieldset>
          ${
            bulkFee
              ? `<label class="field"><span>Tệp CSV <em>*</em></span><input name="content" type="file" accept=".csv,text/csv" aria-describedby="fee-csv-hint" ${state.feeFormCsvFile ? '' : 'required'}></label>
            <p class="field-hint" id="fee-csv-hint">Mỗi dòng: <code>CCCD,số_tiền</code>, không có tiêu đề. Số tiền là số nguyên VND. Căn hộ được xác định theo CCCD đã có trong hệ thống.</p>
            ${state.feeFormCsvFile ? `<p class="field-hint fee-file-note">Tệp đã chọn: <strong>${esc(state.feeFormCsvFile.name)}</strong></p>` : ''}
            <p class="field-hint">Khoản thu nhập từ CSV là bắt buộc</p>`
              : `<label class="field"><span>Số tiền mỗi căn hộ (VND) <em>*</em></span><input name="amount" type="number" min="1" step="1" placeholder="Ví dụ: 560000" value="${esc(state.feeFormDraft.amount)}" required></label>`
          }
          <label class="field"><span>Hạn nộp <em>*</em></span><input name="dueOn" type="date" min="${localDateInput()}" value="${esc(state.feeFormDraft.dueOn)}" required></label>
          ${!bulkFee ? `<div class="field"><span>Áp dụng cho</span><div class="segmented"><label><input type="radio" name="scope" value="all" ${state.feeFormScope === 'all' ? 'checked' : ''} ${bulkFee ? 'disabled' : ''}><span>Tất cả căn hộ</span></label><label><input type="radio" name="scope" value="selected" ${state.feeFormScope === 'selected' ? 'checked' : ''} ${bulkFee ? 'disabled' : ''}><span>Chọn căn hộ</span></label></div></div>` : ''}
          ${!bulkFee && state.feeFormScope === 'selected' ? `<div class="apartment-selection"><label class="field"><span>Chọn tầng</span><select name="feeFloor">${floors}</select></label><div class="selection-toolbar"><span>${state.selectedApartmentIds.size} căn hộ đã chọn</span><button type="button" class="text-button" data-action="toggle-floor-apartments">${state.selectedApartmentIds.size === apartmentList.length && apartmentList.length ? 'Bỏ chọn tầng này' : 'Chọn tất cả tầng này'}</button></div><div class="checkbox-grid">${apartmentList.length ? apartmentList.map((apartment) => `<label class="apartment-checkbox"><input type="checkbox" name="apartmentIds" value="${Number(apartment.id)}" ${state.selectedApartmentIds.has(Number(apartment.id)) ? 'checked' : ''}><span><strong>${esc(apartment.id)}</strong><small>${Number(apartment.area).toLocaleString('vi-VN')} m² · ${esc(apartment.type || apartment['type-name'] || apartment.type_name || 'Căn hộ')}</small></span></label>`).join('') : '<p class="field-hint">Tầng này chưa có căn hộ. Hãy chọn tầng khác hoặc kiểm tra dữ liệu căn hộ.</p>'}</div></div>` : ''}
          ${!bulkFee ? `<label class="check-field"><input type="checkbox" name="optional" ${state.feeFormDraft.optional ? 'checked' : ''}><span><strong>Khoản thu tự nguyện</strong><small>Bỏ chọn nếu đây là khoản thu bắt buộc</small></span></label>` : ''}
          <button class="button button-primary button-large" type="submit" ${state.formBusy ? 'disabled' : ''}>${state.formBusy ? '<span class="spinner spinner-light"></span> Đang tạo…' : icon('plus', 18) + (bulkFee ? ' Nhập khoản thu' : ' Tạo khoản thu')}</button>
        </fieldset></form>
      </section>
      ${renderFeeStatusPanel(filteredFees)}
    </div>
    `
}

function renderFeeTypesPage() {
  const { fees, filteredFees, totalPaid, totalUnpaid, collectedPercent } = feeStatusView()
  return `
    ${feeStatusMetrics(fees, totalPaid, totalUnpaid, collectedPercent)}
    ${renderFeeStatusPanel(filteredFees)}
  `
}

function renderFeeStatusPanel(fees) {
  const summary = summarizeFees(fees)
  const filtered = Boolean(state.feeStatusQuery.trim())
  const showLoading = state.feeStatusLoading && !state.feeStatus.length
  const table = fees.length
    ? `<div class="table-wrap"><table class="data-table fee-status-table"><thead><tr><th scope="col">Khoản thu</th><th scope="col">Hạn nộp</th><th scope="col">Tính chất</th><th scope="col">Tiến độ thu</th><th scope="col" class="align-right">Đã thu</th><th scope="col" class="align-right">Chưa thu</th><th scope="col" class="align-right">Chi tiết</th></tr></thead><tbody>${fees
        .map((fee) => {
          const paid = Array.isArray(fee.paid) ? fee.paid : []
          const unpaid = Array.isArray(fee.unpaid) ? fee.unpaid : []
          const count = paid.length + unpaid.length
          const percent = count ? Math.round((paid.length / count) * 100) : null
          return `<tr><th scope="row">${esc(fee.name)}</th><td>${dateLabel(fee['due-on'])}</td><td>${fee.optional ? '<span class="tag tag-neutral">Tự nguyện</span>' : '<span class="tag tag-blue">Bắt buộc</span>'}</td><td><div class="fee-progress"><div class="fee-progress-track" role="progressbar" aria-label="Tỷ lệ đã thu của ${esc(fee.name)}" aria-valuemin="0" aria-valuemax="100" ${percent === null ? 'aria-valuetext="Chưa có lượt cần thu"' : `aria-valuenow="${percent}"`}><span style="width:${percent ?? 0}%"></span></div><small class="fee-progress-label">${percent === null ? 'Chưa áp dụng' : `${percent}% · ${count} căn`}</small></div></td><td class="align-right"><strong class="fee-count fee-count-paid">${paid.length}</strong></td><td class="align-right"><strong class="fee-count fee-count-unpaid">${unpaid.length}</strong></td><td class="align-right"><button class="button button-secondary button-small" type="button" data-action="open-fee-status-detail" data-name="${esc(fee.name)}" aria-label="Xem chi tiết ${esc(fee.name)}">Xem ${icon('chevron', 14)}</button></td></tr>`
        })
        .join('')}</tbody></table></div>`
    : `<div class="empty-state"><span class="empty-icon">${icon('receipt', 25)}</span><strong>${state.feeStatusQuery ? 'Không tìm thấy khoản thu phù hợp' : 'Chưa có khoản thu'}</strong><p>${state.feeStatusQuery ? 'Hãy thử tên khoản thu khác hoặc mã căn hộ khác.' : state.role === 'admin' ? 'Tạo khoản thu mới để bắt đầu theo dõi tình trạng thu phí.' : 'Các khoản thu sẽ hiển thị sau khi ban quản lý tạo mới.'}</p></div>`
  return `<section class="panel list-panel fee-status-panel" aria-busy="${state.feeStatusLoading}"><div class="panel-heading"><div><h2>Danh sách khoản thu</h2><p>${state.feeStatusLoading ? 'Đang cập nhật dữ liệu…' : state.feeStatusError ? 'Không tải được danh sách khoản thu' : `${fees.length} ${filtered ? 'khoản thu phù hợp' : 'khoản thu trong hệ thống'}`}</p></div><button class="button button-secondary button-small" type="button" data-action="refresh-fee-status" ${state.feeStatusLoading ? 'disabled' : ''}>${icon('refresh', 16)} Tải lại</button></div>
    <div class="fee-status-toolbar"><label class="search-field">${icon('search', 18)}<span class="sr-only">Tìm khoản thu theo tên hoặc mã căn hộ</span><input id="fee-status-search" type="search" placeholder="Tên khoản thu hoặc mã căn hộ" value="${esc(state.feeStatusQuery)}"></label></div>
    ${!state.feeStatusError && !showLoading && fees.length ? `<p class="fee-list-summary">${filtered ? 'Kết quả lọc' : 'Toàn bộ danh sách'} · ${summary.paid.toLocaleString('vi-VN')}/${summary.total.toLocaleString('vi-VN')} lượt đã thu${summary.percent === null ? '' : ` <strong>${summary.percent}%</strong>`}</p>` : ''}
    ${state.feeStatusError ? `<div class="alert alert-error" role="alert">${icon('alert', 17)}<span>${esc(state.feeStatusError)}</span><button class="text-button" data-action="refresh-fee-status">Thử lại</button></div>` : showLoading ? loadingBlock('Đang tải tình trạng thu phí…') : table}
  </section>`
}

function renderFeeStatusModal() {
  const fee = state.feeStatus.find((item) => item.name === state.feeStatusDetail)
  if (!fee) return ''
  const paid = Array.isArray(fee.paid) ? fee.paid : []
  const unpaid = Array.isArray(fee.unpaid) ? fee.unpaid : []
  const count = paid.length + unpaid.length
  const percent = summarizeFees([fee]).percent
  const canDeleteFee = state.role === 'admin'
  const deleteKey = `delete-fee-status-${fee.name}`
  return `<div class="modal-backdrop" data-action="close-fee-status-detail"><section class="modal-card fee-status-modal" role="dialog" aria-modal="true" aria-labelledby="fee-status-title" data-modal-content><div class="modal-heading"><div><span class="eyebrow">Chi tiết khoản thu</span><h2 id="fee-status-title">${esc(fee.name)}</h2><p>Hạn nộp ${dateLabel(fee['due-on'])} · ${fee.optional ? 'Tự nguyện' : 'Bắt buộc'}</p></div><button class="icon-button" type="button" data-action="close-fee-status-detail" aria-label="Đóng">${icon('close', 19)}</button></div>
    <div class="fee-progress fee-progress-wide"><div class="fee-progress-track" role="progressbar" aria-label="Tỷ lệ đã thu" aria-valuemin="0" aria-valuemax="100" ${percent === null ? 'aria-valuetext="Chưa có lượt cần thu"' : `aria-valuenow="${percent}"`}><span style="width:${percent ?? 0}%"></span></div><small class="fee-progress-label">${count ? `${paid.length}/${count} căn đã thu · ${percent}%` : 'Chưa có lượt cần thu'}</small></div>
    ${renderFeeApartmentGroup('Đã thu', paid, 'paid')}
    ${renderFeeApartmentGroup('Chưa thu', unpaid, 'unpaid')}
    ${canDeleteFee ? `<div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-fee-status-detail">Đóng</button><button class="button button-quiet-danger" type="button" data-action="delete-fee-status" data-name="${esc(fee.name)}" ${state.actionBusy === deleteKey ? 'disabled' : ''}>${state.actionBusy === deleteKey ? 'Đang xóa…' : 'Xóa khoản thu'}</button></div>` : ''}
  </section></div>`
}

function renderFeeApartmentGroup(label, ids, tone) {
  return `<div class="fee-detail-group"><h3>${esc(label)} <span class="fee-detail-count">${ids.length}</span></h3>${ids.length ? `<div class="fee-detail-chips">${ids.map((id) => `<span class="fee-detail-chip fee-detail-chip-${tone}">Căn ${esc(id)}</span>`).join('')}</div>` : '<p class="field-hint">Không có căn hộ nào.</p>'}</div>`
}

function renderFloorStepper(value) {
  const floor = Math.min(TOTAL_FLOORS, Math.max(1, Number(value) || 1))
  return `<div class="floor-stepper" role="group" aria-label="Bộ chọn tầng">
    <button type="button" class="floor-stepper-button" data-action="step-floor" data-step="-1" aria-label="Giảm một tầng" ${floor <= 1 ? 'disabled' : ''}>−</button>
    <input id="floor-select" class="floor-stepper-input" type="number" min="1" max="${TOTAL_FLOORS}" step="1" value="${floor}" inputmode="numeric" aria-label="Số tầng hiện tại">
    <button type="button" class="floor-stepper-button" data-action="step-floor" data-step="1" aria-label="Tăng một tầng" ${floor >= TOTAL_FLOORS ? 'disabled' : ''}>+</button>
    <span class="floor-stepper-limit">/ ${TOTAL_FLOORS}</span>
  </div>`
}

function renderApartmentsPage(isLedger) {
  const floorApartments = state.floors.get(Number(state.selectedFloor)) || []
  const selected = floorApartments.find(
    (item) => Number(item.id) === Number(state.selectedApartmentId),
  )
  const isAccountant = state.role === 'accountant'
  return `
    <section class="panel apartment-browser"><div class="apartment-browser-head"><div><h2>${isLedger ? 'Chọn căn hộ' : 'Danh sách căn hộ'}</h2><p>${isLedger ? (isAccountant ? 'Chọn căn hộ để đối chiếu và cập nhật trạng thái thu.' : 'Chọn căn hộ để xem dữ liệu phục vụ kiểm tra, đối chiếu.') : 'Lọc theo tầng để xem các căn hộ đã được khai báo.'}</p></div><div class="floor-select">${renderFloorStepper(state.selectedFloor)}</div></div>
      ${state.loading && !state.floors.has(Number(state.selectedFloor)) ? loadingBlock('Đang tải danh sách căn hộ…') : floorApartments.length ? `<div class="apartment-grid">${floorApartments.map((item) => `<button type="button" class="apartment-card ${Number(item.id) === Number(state.selectedApartmentId) ? 'selected' : ''}" aria-pressed="${Number(item.id) === Number(state.selectedApartmentId)}" data-action="select-apartment" data-id="${Number(item.id)}"><span class="apartment-card-icon">${icon('home', 20)}</span><span class="apartment-card-id">${esc(item.id)}</span><span class="apartment-card-meta">${Number(item.area).toLocaleString('vi-VN')} m²</span><span class="apartment-card-type">${esc(item.type || item['type-name'] || item.type_name || 'Căn hộ')}</span></button>`).join('')}</div>` : `<div class="empty-state"><span class="empty-icon">${icon('building', 25)}</span><strong>Không có căn hộ ở tầng ${state.selectedFloor}</strong><p>Chọn tầng khác để tiếp tục tra cứu.</p></div>`}
    </section>
    ${state.selectedApartmentId ? renderApartmentDetail(selected, { isLedger }) : `<div class="detail-placeholder"><span class="placeholder-icon">${icon('home', 23)}</span><strong>Chưa chọn căn hộ</strong><p>Chọn một căn hộ ở phía trên để xem thông tin chi tiết, cư dân, khoản thu và phương tiện.</p></div>`}`
}

function renderMyApartmentPage() {
  const apartment = state.residentApartment
  if (state.residentApartmentLoading) return loadingBlock('Đang tải thông tin căn hộ…')
  if (state.residentApartmentError)
    return `<div class="alert alert-error">${icon('alert', 18)}<span>${esc(state.residentApartmentError)}</span><button class="text-button" data-action="retry-page">Thử lại</button></div>`
  if (!apartment)
    return '<div class="empty-state"><strong>Chưa có thông tin căn hộ</strong><p>Tài khoản hiện chưa được liên kết với hồ sơ cư dân.</p></div>'
  return `<section class="panel apartment-detail resident-apartment-summary"><div class="panel-heading"><div><h2>Căn hộ ${esc(apartment.id)}</h2></div><button class="icon-button" type="button" data-action="refresh-resident-apartment" aria-label="Tải lại">${icon('refresh', 18)}</button></div>
    <div class="metric-grid resident-summary-metrics"><article class="metric-card"><div class="metric-card-top"><span>Diện tích</span><span class="metric-icon metric-blue">${icon('home', 20)}</span></div><strong class="metric-value">${Number(apartment.area || 0).toLocaleString('vi-VN')} m²</strong></article><article class="metric-card"><div class="metric-card-top"><span>Loại căn hộ</span><span class="metric-icon metric-green">${icon('building', 20)}</span></div><strong class="metric-value">${esc(apartment.type || apartment['type-name'] || '—')}</strong></article><article class="metric-card"><div class="metric-card-top"><span>Phí dịch vụ</span><span class="metric-icon metric-amber">${icon('receipt', 20)}</span></div><strong class="metric-value">${money(apartment['service-rate'] ?? apartment.service_rate ?? 0)}</strong></article></div>
  </section>
  ${renderApartmentTabs()}`
}

function renderApartmentDetail(apartment, { isLedger = false } = {}) {
  const roleCanEdit = state.role === 'accountant'
  const title = apartment ? `Căn hộ ${apartment.id}` : `Căn hộ ${state.selectedApartmentId}`
  const summary =
    state.role === 'admin' || state.role === 'accountant'
      ? ''
      : `<section class="panel apartment-detail"><div class="panel-heading"><div><span class="eyebrow">Thông tin căn hộ</span><h2>${esc(title)}</h2><p>${apartment ? `${Number(apartment.area).toLocaleString('vi-VN')} m² · ${esc(apartment.type || apartment['type-name'] || apartment.type_name || 'Căn hộ')}` : 'Thông tin căn hộ đang chọn.'}</p></div><button class="icon-button" type="button" data-action="refresh-apartment" aria-label="Tải lại dữ liệu căn hộ">${icon('refresh', 18)}</button></div></section>`
  if (isLedger)
    return `${summary}<section class="panel accountant-ledger-panel">${renderApartmentContext()}${renderApartmentFeesPanel({ roleCanEdit })}</section>`
  return `${summary}${renderApartmentTabs()}`
}

function renderApartmentResidentsPanel() {
  const isAdmin = state.role === 'admin'
  const residents = isAdmin ? state.apartmentResidents : state.householdResidents
  const loading = isAdmin ? state.apartmentResidentsLoading : state.householdResidentsLoading
  const error = isAdmin ? state.apartmentResidentsError : state.householdResidentsError
  const retryAction = isAdmin ? 'retry-apartment-residents' : 'retry-household-residents'
  const residentCount = residents.length
  return `<section class="apartment-tab-content">
    <div class="panel-heading"><div><h2>Thành viên</h2><p>${residentCount} hồ sơ cư dân được ghi nhận.</p></div>${isAdmin ? `<button class="button button-primary button-small" type="button" data-action="show-create-resident">${icon('plus', 16)} Thêm cư dân</button>` : ''}</div>
    ${error ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(error)}</span><button class="text-button" data-action="${retryAction}">Thử lại</button></div>` : ''}
    ${loading ? loadingBlock('Đang tải hồ sơ cư dân…') : residents.length ? renderResidentsTable(residents) : `<div class="empty-state compact-empty"><span class="empty-icon">${icon('users', 22)}</span><strong>Chưa có hồ sơ cư dân</strong><p>${isAdmin ? 'Căn hộ này chưa được ghi nhận cư dân. Hãy thêm hồ sơ đầu tiên.' : 'Chưa có thành viên nào được ghi nhận trong căn hộ này.'}</p>${isAdmin ? `<button class="button button-secondary button-small" type="button" data-action="show-create-resident">${icon('plus', 15)} Thêm cư dân</button>` : ''}</div>`}
  </section>`
}

function renderApartmentContext() {
  if (state.role === 'resident') return ''
  const apartment = (state.floors.get(Number(state.selectedFloor)) || []).find(
    (item) => Number(item.id) === Number(state.selectedApartmentId),
  )
  return `<div class="apartment-workspace-heading"><h2>Căn hộ ${esc(state.selectedApartmentId)}</h2><p>${apartment ? `${Number(apartment.area).toLocaleString('vi-VN')} m² · ${esc(apartment.type || apartment['type-name'] || apartment.type_name || 'Căn hộ')}` : 'Thông tin căn hộ đang chọn'}</p></div>`
}

function renderApartmentTabs() {
  const tabs = [
    { id: 'residents', label: 'Cư dân', icon: 'users' },
    { id: 'fees', label: 'Khoản thu', icon: 'receipt' },
    { id: 'vehicles', label: 'Phương tiện', icon: 'car' },
  ]
  const activeTab = tabs.some((tab) => tab.id === state.activeApartmentTab)
    ? state.activeApartmentTab
    : 'residents'
  const content =
    activeTab === 'residents'
      ? renderApartmentResidentsPanel()
      : activeTab === 'fees'
        ? renderApartmentFeesPanel()
        : renderApartmentVehiclesPanel()
  return `<section class="panel apartment-workspace">
    ${renderApartmentContext()}
    <div class="apartment-tabs" role="tablist" aria-label="Thông tin căn hộ">
      ${tabs.map((tab) => `<button class="apartment-tab apartment-tab-${tab.id} ${activeTab === tab.id ? 'active' : ''}" type="button" role="tab" id="apartment-tab-${tab.id}" aria-selected="${activeTab === tab.id}" aria-controls="apartment-tab-panel" tabindex="${activeTab === tab.id ? '0' : '-1'}" data-action="select-apartment-tab" data-tab="${tab.id}"><span class="apartment-tab-icon">${icon(tab.icon, 17)}</span><span>${tab.label}</span></button>`).join('')}
    </div>
    <div id="apartment-tab-panel" class="apartment-tab-panel" role="tabpanel" aria-labelledby="apartment-tab-${activeTab}">${content}</div>
  </section>`
}

function renderApartmentFeesPanel({ roleCanEdit = false } = {}) {
  const fees = state.apartmentFees
  const selectedFees = roleCanEdit ? fees.filter((fee) => state.selectedFeeNames.has(fee.name)) : []
  const selectedStatus = selectedFees.length ? Boolean(selectedFees[0].paid) : null
  const selectedAmount = selectedFees.reduce((total, fee) => total + Number(fee.amount || 0), 0)
  const unpaidCount = fees.filter((fee) => !fee.paid).length
  const busy = state.actionBusy === 'bulk-fees'

  const bulkToolbar = roleCanEdit
    ? `<div class="fee-bulk-toolbar">
        <div class="fee-bulk-actions">
          <button class="button button-secondary button-small" type="button" data-action="select-all-unpaid-fees" ${unpaidCount ? '' : 'disabled'}>Chọn tất cả khoản chưa thu</button>
          <button class="button button-secondary button-small" type="button" data-action="clear-fee-selection" ${selectedFees.length && !busy ? '' : 'disabled'}>Bỏ chọn</button>
        </div>
        <div class="fee-bulk-summary">
          <span>${selectedFees.length} đã chọn</span>
          <strong>Tổng tiền: ${money(selectedAmount)}</strong>
          <button class="button button-primary button-small" type="button" data-action="bulk-update-fees" data-paid="${selectedStatus === true ? 'false' : 'true'}" ${selectedFees.length && !busy ? '' : 'disabled'}>${busy ? 'Đang cập nhật…' : selectedStatus === true ? 'Hoàn tác các khoản đã chọn' : 'Xác nhận thu các khoản đã chọn'}</button>
        </div>
      </div>`
    : ''

  const table = fees.length
    ? `<div class="table-wrap"><table class="data-table fee-status-table"><thead><tr>${roleCanEdit ? '<th scope="col" class="fee-select-column">Chọn</th>' : ''}<th scope="col">Tên</th><th scope="col">Hạn nộp</th><th scope="col">Tính chất</th><th scope="col" class="align-right">Số tiền</th><th scope="col">Trạng thái</th>${roleCanEdit ? '<th scope="col" class="align-right">Thao tác</th>' : ''}</tr></thead><tbody>${fees
        .map((fee) => {
          const isPaid = Boolean(fee.paid)
          const key = `${fee.name}-${state.selectedApartmentId}`
          const isSelected = roleCanEdit && state.selectedFeeNames.has(fee.name)
          return `<tr class="${isSelected ? 'fee-row-selected' : ''}">${roleCanEdit ? `<td class="fee-select-column"><input class="fee-row-checkbox" type="checkbox" data-fee-select="${esc(fee.name)}" aria-label="Chọn khoản thu ${esc(fee.name)}" ${isSelected ? 'checked' : ''} ${busy ? 'disabled' : ''}></td>` : ''}<td>${esc(fee.name)}<small class="table-subtext">Tạo ngày ${dateLabel(fee['created-at'] || fee.created_at)}</small></td><td>${dateLabel(fee['due-on'] || fee.due_on)}</td><td>${fee.optional ? '<span class="tag tag-neutral">Tự nguyện</span>' : '<span class="tag tag-blue">Bắt buộc</span>'}</td><td class="align-right amount-cell">${money(fee.amount)}</td><td><span class="status-pill ${isPaid ? 'status-paid' : 'status-pending'}"><span></span>${isPaid ? 'Đã thu' : 'Chưa thu'}</span></td>${roleCanEdit ? `<td class="align-right"><button class="button ${isPaid ? 'button-secondary' : 'button-primary'} button-small" data-action="toggle-paid" data-name="${esc(fee.name)}" data-paid="${isPaid ? 'false' : 'true'}" ${state.actionBusy === key || busy ? 'disabled' : ''}>${state.actionBusy === key ? 'Đang lưu…' : isPaid ? 'Hoàn tác' : 'Xác nhận thu'}</button></td>` : ''}</tr>`
        })
        .join(
          '',
        )}</tbody></table></div><div class="table-footnote">${roleCanEdit ? 'Chỉ có thể chọn các khoản cùng trạng thái. Có thể chọn tất cả khoản chưa thu để thao tác nhanh.' : 'Chế độ chỉ xem: dữ liệu không thể chỉnh sửa bằng tài khoản này.'}</div>`
    : `<div class="empty-state compact-empty"><span class="empty-icon">${icon('wallet', 25)}</span><strong>Chưa có khoản thu</strong><p>Căn hộ này hiện chưa có khoản thu được ghi nhận.</p></div>`

  return `<section class="apartment-tab-content apartment-fees-panel"><div class="panel-heading"><div><h2>Khoản thu</h2><p>${state.feesLoading ? 'Đang tải dữ liệu khoản thu…' : `${fees.length} khoản thu được ghi nhận.`}</p></div><button class="button button-secondary button-small" type="button" data-action="refresh-apartment-fees">${icon('refresh', 15)} Tải lại</button></div>
    ${state.apartmentFeesError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.apartmentFeesError)}</span><button class="text-button" data-action="refresh-apartment-fees">Thử lại</button></div>` : state.feesLoading ? loadingBlock('Đang tải khoản thu…') : `${bulkToolbar}${table}`}
  </section>`
}

function vehicleTypeLabel(type) {
  const labels = { bike: 'Xe đạp', motorbike: 'Xe máy', car: 'Ô tô' }
  return labels[String(type || '').toLowerCase()] || String(type || 'Không xác định')
}

function renderVehicleTable(vehicles, { canDelete = false } = {}) {
  if (!vehicles.length)
    return `<div class="empty-state compact-empty"><span class="empty-icon">${icon('car', 24)}</span><strong>Chưa có phương tiện</strong><p>${state.role === 'resident' ? 'Căn hộ hiện chưa có phương tiện được duyệt.' : 'Căn hộ này hiện chưa có phương tiện được ghi nhận.'}</p></div>`
  return `<div class="table-wrap"><table class="data-table vehicle-table"><thead><tr><th scope="col">Loại phương tiện</th><th scope="col">Biển kiểm soát</th><th scope="col">Hãng xe</th><th scope="col">Năm sản xuất</th>${canDelete ? '<th scope="col" class="align-right">Thao tác</th>' : ''}</tr></thead><tbody>${vehicles.map((vehicle) => `<tr><td><strong>${esc(vehicleTypeLabel(vehicle.type))}</strong></td><td>${vehicle['license-plate'] ? esc(vehicle['license-plate']) : '—'}</td><td>${vehicle.brand ? esc(vehicle.brand) : '—'}</td><td>${vehicle['manufactured-year'] || '—'}</td>${canDelete ? `<td class="align-right"><button class="button button-quiet-danger button-small" type="button" data-action="delete-vehicle" data-id="${Number(vehicle.id)}" ${state.actionBusy === `vehicle-${Number(vehicle.id)}` ? 'disabled' : ''}>${state.actionBusy === `vehicle-${Number(vehicle.id)}` ? 'Đang xóa…' : `${icon('close', 14)} Xóa`}</button></td>` : ''}</tr>`).join('')}</tbody></table></div>`
}

function renderVehicleRequestsPage() {
  // VehicleAdditionRequest flattens Vehicle in the API response. The backend
  // serializes Vehicle.apartment as the top-level JSON field "apartment".
  const requests = state.vehicleRequests
  const content = requests.length
    ? `<div class="table-wrap"><table class="data-table vehicle-table"><thead><tr><th scope="col">Căn hộ</th><th scope="col">Người yêu cầu</th><th scope="col">Loại</th><th scope="col">Biển kiểm soát</th><th scope="col">Hãng</th><th scope="col">Năm sản xuất</th><th scope="col" class="align-right">Thao tác</th></tr></thead><tbody>${requests.map((request) => `<tr><td>${request.apartment ? `${esc(request.apartment)}` : '—'}</td><td>${esc(request['requested-by'] || 'Cư dân')}</td><td>${esc(vehicleTypeLabel(request.type))}</td><td>${request['license-plate'] ? esc(request['license-plate']) : '—'}</td><td>${request.brand ? esc(request.brand) : '—'}</td><td>${request['manufactured-year'] || '—'}</td><td><div class="vehicle-action-buttons"><button class="button button-primary button-small" type="button" data-action="approve-vehicle-request" data-id="${Number(request.id)}" ${state.actionBusy === `vehicle-request-${Number(request.id)}` ? 'disabled' : ''}>Duyệt</button><button class="button button-quiet-danger button-small" type="button" data-action="reject-vehicle-request" data-id="${Number(request.id)}" ${state.actionBusy === `vehicle-request-${Number(request.id)}` ? 'disabled' : ''}>Từ chối</button></div></td></tr>`).join('')}</tbody></table></div>`
    : `<div class="empty-state compact-empty"><strong>Không có yêu cầu chờ duyệt</strong><p>Hiện không có yêu cầu đăng ký phương tiện nào đang chờ xử lý.</p></div>`
  return `<section class="panel vehicle-requests-section vehicle-requests-standalone"><div class="panel-heading"><div><h2>Chờ duyệt</h2><p>${state.vehicleRequestsLoading ? 'Đang tải yêu cầu…' : `${requests.length} yêu cầu chờ xử lý.`}</p></div><button class="button button-secondary button-small" type="button" data-action="refresh-vehicle-requests">${icon('refresh', 15)} Tải lại</button></div>
    ${state.vehicleRequestsError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.vehicleRequestsError)}</span><button class="text-button" data-action="refresh-vehicle-requests">Thử lại</button></div>` : state.vehicleRequestsLoading ? loadingBlock('Đang tải yêu cầu phương tiện…') : content}
  </section>`
}

function renderApartmentVehiclesPanel() {
  const isAdmin = state.role === 'admin'
  return `<section class="apartment-tab-content apartment-vehicles-panel"><div class="panel-heading"><div><h2>Phương tiện</h2><p>${state.vehiclesLoading ? 'Đang tải dữ liệu…' : `${state.vehicles.length} phương tiện đã được duyệt.`}</p></div><div class="vehicle-panel-actions"><button class="button button-secondary button-small" type="button" data-action="refresh-apartment-vehicles">${icon('refresh', 15)} Tải lại</button><button class="button button-primary button-small" type="button" data-action="show-vehicle-form">${icon('plus', 15)} ${isAdmin ? 'Thêm phương tiện' : 'Đăng ký phương tiện'}</button></div></div>
    ${state.vehiclesError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.vehiclesError)}</span><button class="text-button" data-action="refresh-apartment-vehicles">Thử lại</button></div>` : state.vehiclesLoading ? loadingBlock('Đang tải danh sách phương tiện…') : renderVehicleTable(state.vehicles, { canDelete: isAdmin })}
    ${isAdmin ? '' : `<p class="table-footnote vehicle-request-note">Yêu cầu đăng ký phương tiện sẽ được gửi tới Ban quản lý để xét duyệt. Phương tiện chỉ xuất hiện trong danh sách sau khi được duyệt.</p>`}
  </section>`
}

function renderVehicleFormModal() {
  const isAdmin = state.role === 'admin'
  const title = isAdmin ? 'Thêm phương tiện vào căn hộ' : 'Đăng ký phương tiện'
  return `<div class="modal-backdrop" data-action="close-vehicle-form"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="vehicle-form-title" data-modal-content>
    <div class="modal-heading"><div><span class="eyebrow">${isAdmin ? 'Phương tiện' : 'Yêu cầu đăng ký'}</span><h2 id="vehicle-form-title">${title}</h2></div><button class="icon-button" type="button" data-action="close-vehicle-form" aria-label="Đóng">${icon('close', 19)}</button></div>
    ${state.vehicleFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.vehicleFormError)}</span></div>` : ''}
    <form id="vehicle-request-form" class="form-stack">
      <label class="field"><span>Loại phương tiện <em>*</em></span><select name="vehicleType" required><option value="bike">Xe đạp</option><option value="motorbike" selected>Xe máy</option><option value="car">Ô tô</option></select></label>
      <label class="field"><span>Biển kiểm soát (tùy chọn)</span><input name="vehicleLicensePlate" type="text" maxlength="20" placeholder="Ví dụ: 29A-123.45"></label>
      <div class="form-row"><label class="field"><span>Hãng xe (tùy chọn)</span><input name="vehicleBrand" type="text" maxlength="80" placeholder="Ví dụ: Honda"></label><label class="field"><span>Năm sản xuất (tùy chọn)</span><input name="vehicleManufacturedYear" type="number" min="1886" max="${new Date().getFullYear() + 1}" step="1" placeholder="Ví dụ: 2024"></label></div>
      <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-vehicle-form">Hủy</button><button class="button button-primary" type="submit" ${state.vehicleFormBusy ? 'disabled' : ''}>${state.vehicleFormBusy ? 'Đang gửi…' : isAdmin ? 'Thêm phương tiện' : 'Gửi yêu cầu'}</button></div>
    </form>
  </section></div>`
}

function renderResidentsTable(residents) {
  return `<div class="table-wrap"><table class="data-table resident-table"><thead><tr><th scope="col">Họ tên</th><th scope="col">Giới tính</th><th scope="col">Ngày sinh</th><th scope="col">Ngày vào</th><th scope="col">Quan hệ</th><th scope="col" class="align-right">Thao tác</th></tr></thead><tbody>${residents
    .map((resident) => {
      const id = Number(resident.id)
      const hoverMessage = resident['has-account']
        ? 'Cư dân đã có tài khoản.'
        : 'Tạo tài khoản cho cư dân này.'
      return `<tr class="clickable-row" data-action="open-resident-detail" data-id="${id}" tabindex="0" aria-label="Xem chi tiết cư dân ${esc(resident.name)}"><td>${esc(resident.name)}</td><td>${esc(genderLabel(resident.gender))}</td><td>${dateLabel(resident['date-of-birth'])}</td><td>${dateLabel(resident['moved-in'])}</td><td>${esc(residentRelationLabel(resident))}</td><td class="align-right"><div class="resident-action-buttons">${state.role === 'admin' ? `<button class="button button-primary button-small" type="button" data-action="create-account-for-resident" data-id="${id}" title="${hoverMessage}" ${resident['has-account'] ? 'disabled' : ''}>Tạo tài khoản</button>` : ''}<button class="button button-secondary button-small" type="button" data-action="open-resident-detail" data-id="${id}">Xem ${icon('chevron', 14)}</button></div></td></tr>`
    })
    .join('')}</tbody></table></div>`
}

function renderResidentDetailModal() {
  const resident = state.selectedResident
  if (!resident) return ''
  const apartmentId =
    state.page === 'my-apartment' ? state.residentApartment?.id : state.selectedApartmentId
  return `<div class="modal-backdrop" data-action="close-resident-detail"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="resident-detail-title" data-modal-content>
    <div class="modal-heading"><div><span class="eyebrow">Hồ sơ cư dân</span><h2 id="resident-detail-title">${esc(resident.name)}</h2>${apartmentId ? `<p>Căn hộ ${esc(apartmentId)}</p>` : ''}</div><button class="icon-button" type="button" data-action="close-resident-detail" aria-label="Đóng">${icon('close', 19)}</button></div>
    <div class="table-wrap"><table class="data-table resident-detail-table"><tbody>
      <tr><td><strong>Họ tên</strong></td><td>${esc(resident.name)}</td></tr>
      <tr><td><strong>CCCD</strong></td><td>${resident['citizen-id'] ? esc(resident['citizen-id']) : '—'}</td></tr>
      <tr><td><strong>Giới tính</strong></td><td>${esc(genderLabel(resident.gender))}</td></tr>
      <tr><td><strong>Ngày sinh</strong></td><td>${dateLabel(resident['date-of-birth'])}</td></tr>
      <tr><td><strong>Ngày vào</strong></td><td>${dateLabel(resident['moved-in'])}</td></tr>
      <tr><td><strong>Quan hệ</strong></td><td>${esc(residentRelationLabel(resident))}</td></tr>
    </tbody></table></div>
    <div class="modal-actions">${state.role === 'admin' ? `<button class="button button-primary" type="button" data-action="edit-resident" data-id="${Number(resident.id)}">${icon('edit', 16)} Sửa hồ sơ</button>` : ''}<button class="button button-secondary" type="button" data-action="close-resident-detail">Đóng</button></div>
  </section></div>`
}

function renderResidentFormModal({ editing = false } = {}) {
  const draft = state.residentFormDraft
  const title = editing ? 'Sửa hồ sơ cư dân' : 'Thêm cư dân'
  const formId = editing ? 'edit-resident-form' : 'create-resident-form'
  const busy = state.residentFormBusy
  const submitLabel = editing ? 'Lưu thay đổi' : 'Tạo hồ sơ'
  const busyLabel = editing ? 'Đang lưu…' : 'Đang tạo…'
  return `<div class="modal-backdrop" data-action="close-resident-modal"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="resident-form-title" data-modal-content>
    <div class="modal-heading"><h2 id="resident-form-title">${title}</h2><button class="icon-button" type="button" data-action="close-resident-modal" aria-label="Đóng">${icon('close', 19)}</button></div>
    ${state.residentFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.residentFormError)}</span></div>` : ''}
    <form id="${formId}" class="form-stack">
      <label class="field"><span>Họ tên <em>*</em></span><input name="residentName" type="text" maxlength="100" placeholder="Ví dụ: Nguyễn Văn A" value="${esc(draft.name)}" required autofocus></label>
      <div class="form-row">
        <label class="field"><span>CCCD (tùy chọn)</span><input name="residentCitizenId" type="text" maxlength="20" inputmode="numeric" placeholder="Ví dụ: 012345678901" value="${esc(draft.citizenId)}"></label>
        <label class="field"><span>Quan hệ với chủ hộ <em>*</em></span><select name="residentRelation" required>${residentRelationOptions(draft.relation)}</select></label>
      </div>
      <div class="form-row">
        <label class="field"><span>Giới tính <em>*</em></span><select name="residentGender" required><option value="0" ${draft.gender === '0' ? 'selected' : ''}>Nam</option><option value="1" ${draft.gender === '1' ? 'selected' : ''}>Nữ</option></select></label>
        <label class="field"><span>Ngày sinh <em>*</em></span><input name="residentDob" type="date" max="${localDateInput()}" value="${esc(draft.dateOfBirth)}" required></label>
      </div>
      <label class="field"><span>Ngày vào <em>*</em></span><input name="residentMovedIn" type="date" value="${esc(draft.movedIn)}" required></label>
      <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-resident-modal">Hủy</button><button class="button button-primary" type="submit" ${busy ? 'disabled' : ''}>${busy ? `<span class="spinner spinner-light"></span> ${busyLabel}` : icon(editing ? 'edit' : 'plus', 17) + ` ${submitLabel}`}</button></div>
    </form>
  </section></div>`
}

function optionsFloor(selected) {
  return Array.from({ length: TOTAL_FLOORS }, (_, index) => index + 1)
    .map(
      (floor) =>
        `<option value="${floor}" ${Number(floor) === Number(selected) ? 'selected' : ''}>Tầng ${floor}</option>`,
    )
    .join('')
}

function renderUsersPage() {
  const users = state.users
  const roleOptions = [
    { value: '', label: 'Tất cả vai trò' },
    ...state.roles
      .filter((role) => ['admin', 'accountant', 'resident'].includes(String(role).toLowerCase()))
      .map((role) => ({
        value: role,
        label: ROLE_INFO[String(role).toLowerCase()]?.label || role,
      })),
  ]
  return `
    <div class="users-toolbar"><label class="search-field">${icon('search', 18)}<span class="sr-only">Tìm tài khoản theo tên đăng nhập</span><input id="user-search" type="search" placeholder="Tên đăng nhập" value="${esc(state.userFilters.username)}"></label><select id="user-role-filter" aria-label="Lọc theo vai trò">${roleOptions.map((item) => `<option value="${esc(item.value)}" ${state.userFilters.role === item.value ? 'selected' : ''}>${esc(item.label)}</option>`).join('')}</select><button class="button button-secondary" type="button" data-action="refresh-users">${icon('refresh', 17)} Tải lại</button><button class="button button-primary" type="button" data-action="show-create-user">${icon('plus', 18)} Tạo tài khoản</button></div>
    <section class="panel users-panel"><div class="panel-heading"><div><h2>Danh sách tài khoản</h2><p>${state.usersLoading ? 'Đang cập nhật danh sách…' : `${users.length} tài khoản phù hợp với bộ lọc.`}</p></div></div>
      ${
        state.usersLoading && !users.length
          ? loadingBlock('Đang tải danh sách tài khoản…')
          : users.length
            ? `<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">Người dùng</th><th scope="col">Tên đăng nhập</th><th scope="col">Vai trò</th><th scope="col" class="align-right">Thao tác</th></tr></thead><tbody>${users
                .map((user) => {
                  const role = String(user.role || '').toLowerCase()
                  const roleInfo = ROLE_INFO[role] || { label: role, initials: 'BM' }
                  const canIdentifyCurrentUser = Boolean(state.username)
                  const isCurrentUser = canIdentifyCurrentUser && user.username === state.username
                  const editAction = `<button class="button button-secondary button-small" type="button" data-action="edit-user" data-username="${esc(user.username)}" ${state.userEditFormBusy ? 'disabled' : ''}>${icon('edit', 15)} Sửa</button>`
                  const deleteAction = isCurrentUser
                    ? '<span class="current-user-note">Tài khoản hiện tại</span>'
                    : `<button class="button button-quiet-danger button-small" type="button" data-action="delete-user" data-username="${esc(user.username)}" ${canIdentifyCurrentUser ? '' : 'disabled title="Đăng nhập lại để xác định tài khoản đang sử dụng"'}>${icon('close', 15)} Xóa tài khoản</button>`
                  return `<tr><td><div class="user-cell"><span class="avatar avatar-small">${esc(roleInfo.initials)}</span><span>${esc(user['display-name'] || user.display_name || user.username)}</span></div></td><td>${esc(user.username)}</td><td><span class="role-pill role-${esc(role)}">${esc(roleInfo.label)}</span></td><td class="align-right user-row-actions"><div class="user-row-action-group">${editAction}${deleteAction}</div></td></tr>`
                })
                .join('')}</tbody></table></div>`
            : '<div class="empty-state"><span class="empty-icon">' +
              icon('users', 25) +
              '</span><strong>Không tìm thấy tài khoản</strong><p>Hãy thay đổi từ khóa hoặc bộ lọc vai trò.</p></div>'
      }
    </section>
    ${state.showCreateUser ? renderCreateUserModal() : ''}
    ${state.editingUser ? renderEditUserModal() : ''}`
}

function renderEditUserModal() {
  const user = state.editingUser
  if (!user) return ''
  const displayName = String(user['display-name'] || user.display_name || '').trim()

  return `<div class="modal-backdrop" data-action="close-edit-user-modal"><section class="modal-card account-edit-modal-card" role="dialog" aria-modal="true" aria-labelledby="edit-user-title" data-modal-content>
    <div class="modal-heading"><h2 id="edit-user-title">Sửa tài khoản</h2><button class="icon-button" type="button" data-action="close-edit-user-modal" aria-label="Đóng">${icon('close', 19)}</button></div>
    <div class="account-edit-summary">
      <div class="account-edit-summary-row"><span>Tên hiển thị hiện tại:</span><strong>${esc(displayName || 'Chưa có dữ liệu')}</strong></div>
    </div>
    ${state.userEditFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.userEditFormError)}</span></div>` : ''}
    <form id="edit-user-form" class="form-stack">
      <label class="field"><span>Tên hiển thị mới</span><input name="displayName" type="text" maxlength="100" placeholder="Để trống nếu không thay đổi"></label>
      <label class="field"><span>Mật khẩu mới</span><input name="newPassword" type="password" autocomplete="new-password" minlength="6" placeholder="Để trống nếu không thay đổi"></label>
      <label class="field"><span>Xác nhận mật khẩu mới</span><input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" placeholder="Nhập lại mật khẩu mới"></label>
      <div class="modal-actions"><button class="button button-secondary" type="button" data-action="cancel-edit-user">Hủy</button><button class="button button-primary" type="submit" ${state.userEditFormBusy ? 'disabled' : ''}>${state.userEditFormBusy ? 'Đang lưu…' : 'Lưu thay đổi'}</button></div>
    </form>
  </section></div>`
}

function renderCreateUserModal() {
  const roles = state.roles.filter((role) =>
    ['admin', 'accountant', 'resident'].includes(String(role).toLowerCase()),
  )
  const selectedRole = state.createUserRole || String(roles[0] || '').toLowerCase()
  const isResidentRole = selectedRole === 'resident'
  return `<div class="modal-backdrop" data-action="close-user-modal"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-user-title" data-modal-content><div class="modal-heading"><div><span class="eyebrow">Tài khoản mới</span><h2 id="create-user-title">Tạo tài khoản mới</h2></div><button class="icon-button" type="button" data-action="close-user-modal" aria-label="Đóng">${icon('close', 19)}</button></div>
    ${state.userFormError ? `<div class="alert alert-error">${icon('alert', 17)}<span>${esc(state.userFormError)}</span></div>` : ''}
    <form id="create-user-form" class="form-stack">
      <label class="field"><span>Tên hiển thị <em>*</em></span><input name="displayName" type="text" maxlength="100" placeholder="Ví dụ: Nguyễn Văn A" required></label>
      <label class="field"><span>Tên đăng nhập <em>*</em></span><input name="username" type="text" autocomplete="off" maxlength="50" placeholder="Ví dụ: ke_toan_01" required></label>
      <label class="field"><span>Mật khẩu <em>*</em></span><input name="password" type="password" autocomplete="new-password" minlength="6" placeholder="Tối thiểu 6 ký tự" required></label>
      <label class="field"><span>Vai trò <em>*</em></span><select name="role" required>${roles
        .map((role) => {
          const value = String(role).toLowerCase()
          return `<option value="${esc(value)}" ${value === selectedRole ? 'selected' : ''}>${esc(ROLE_INFO[value]?.label || role)}</option>`
        })
        .join('')}</select></label>
      <label class="field" id="resident-account-link-field" ${isResidentRole ? '' : 'hidden'}><span>Mã hồ sơ cư dân</span><input name="belongsTo" type="number" min="1" step="1" inputmode="numeric" placeholder="Nhập ID hồ sơ cư dân đã tồn tại" value="${esc(state.createUserBelongsTo)}" ${isResidentRole ? 'required' : ''}></label>
      <div class="modal-actions"><button class="button button-secondary" type="button" data-action="close-user-modal">Hủy</button><button class="button button-primary" type="submit" ${state.formBusy ? 'disabled' : ''}>${state.formBusy ? 'Đang tạo…' : icon('plus', 17) + ' Tạo tài khoản'}</button></div>
    </form></section></div>`
}

async function getFloor(floor, { force = false } = {}) {
  const key = Number(floor)
  if (!force && state.floors.has(key)) return state.floors.get(key)
  const apartments = await api.apartments(key)
  state.floors.set(key, apartments)
  return apartments
}

async function loadAllFloors() {
  const floors = Array.from({ length: TOTAL_FLOORS }, (_, index) => index + 1)
  let cursor = 0
  let failures = 0
  const workers = Array.from({ length: 6 }, async () => {
    while (cursor < floors.length) {
      const floor = floors[cursor++]
      try {
        await getFloor(floor)
      } catch {
        failures += 1
      }
    }
  })
  await Promise.all(workers)
  const apartments = [...state.floors.values()].flat()
  return { apartments, failures }
}

function isDueInCurrentMonth(unixSeconds) {
  const timestamp = Number(unixSeconds)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return false
  const dueDate = new Date(timestamp * 1000)
  const now = new Date()
  return dueDate.getFullYear() === now.getFullYear() && dueDate.getMonth() === now.getMonth()
}

function feeDueOn(fee) {
  return fee?.['due-on'] ?? fee?.due_on ?? fee?.dueOn
}

function feeStatusKey(fee) {
  return `${String(fee.name || '')}::${Number(feeDueOn(fee))}`
}

async function calculateMonthlyOutstandingAmount(feeStatuses) {
  const monthlyRequiredFees = feeStatuses.filter(
    (fee) => !fee.optional && isDueInCurrentMonth(feeDueOn(fee)),
  )
  const unpaidApartmentsByFee = new Map()
  const apartmentIds = new Set()

  monthlyRequiredFees.forEach((fee) => {
    const unpaidIds = new Set((Array.isArray(fee.unpaid) ? fee.unpaid : []).map(String))
    unpaidApartmentsByFee.set(feeStatusKey(fee), unpaidIds)
    unpaidIds.forEach((id) => apartmentIds.add(id))
  })

  if (!apartmentIds.size) return 0

  const ids = [...apartmentIds]
  const feeDetailsByApartment = new Map()
  let cursor = 0
  let failures = 0
  const workers = Array.from({ length: Math.min(6, ids.length) }, async () => {
    while (cursor < ids.length) {
      const apartmentId = ids[cursor++]
      try {
        const fees = await api.apartmentFees(apartmentId)
        feeDetailsByApartment.set(apartmentId, fees)
      } catch {
        failures += 1
      }
    }
  })
  await Promise.all(workers)

  if (failures) {
    throw new Error(`Không tải được chi tiết của ${failures} căn hộ.`)
  }

  const expectedUnpaidCount = [...unpaidApartmentsByFee.values()].reduce(
    (total, idsForFee) => total + idsForFee.size,
    0,
  )
  let matchedUnpaidCount = 0
  let totalAmount = 0

  feeDetailsByApartment.forEach((fees, apartmentId) => {
    fees.forEach((fee) => {
      const unpaidIds = unpaidApartmentsByFee.get(feeStatusKey(fee))
      if (
        !unpaidIds ||
        !unpaidIds.has(apartmentId) ||
        fee.paid !== false ||
        fee.optional ||
        !isDueInCurrentMonth(feeDueOn(fee))
      ) {
        return
      }

      const amount = Number(fee.amount)
      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error('Dữ liệu số tiền của khoản thu không hợp lệ.')
      }
      totalAmount += amount
      matchedUnpaidCount += 1
    })
  })

  if (matchedUnpaidCount !== expectedUnpaidCount) {
    throw new Error('Dữ liệu chi tiết khoản thu không khớp với trạng thái thu phí.')
  }

  return totalAmount
}

async function loadOverviewMetrics() {
  if (!['admin', 'accountant'].includes(state.role)) return

  state.overviewMetricsLoading = true
  state.overviewFeeStatusError = ''
  state.overviewAmountError = ''
  state.overviewVehicleRequestsError = ''
  state.overviewRemainingAmount = null
  state.overviewVoluntaryRate = null
  state.overviewVoluntaryPaid = 0
  state.overviewVoluntaryTotal = 0
  state.overviewPendingVehicleCount = null
  if (state.page === 'overview') render()

  const [feeStatusResult, vehicleRequestsResult] = await Promise.allSettled([
    api.feeStatus(),
    state.role === 'admin' ? api.vehicleRequests() : Promise.resolve([]),
  ])

  if (feeStatusResult.status === 'fulfilled') {
    const voluntaryFees = feeStatusResult.value.filter((fee) => fee.optional)
    const summary = summarizeFees(voluntaryFees)
    state.overviewVoluntaryPaid = summary.paid
    state.overviewVoluntaryTotal = summary.total
    state.overviewVoluntaryRate = summary.percent

    try {
      state.overviewRemainingAmount = await calculateMonthlyOutstandingAmount(feeStatusResult.value)
    } catch (error) {
      state.overviewAmountError = error.message
    }
  } else {
    state.overviewFeeStatusError =
      feeStatusResult.reason?.message || 'Không tải được trạng thái thu phí.'
  }

  if (state.role === 'admin') {
    if (vehicleRequestsResult.status === 'fulfilled') {
      state.vehicleRequests = vehicleRequestsResult.value
      state.overviewPendingVehicleCount = vehicleRequestsResult.value.length
    } else {
      state.overviewVehicleRequestsError =
        vehicleRequestsResult.reason?.message || 'Không tải được yêu cầu phương tiện.'
    }
  }

  state.overviewMetricsLoading = false
  if (state.page === 'overview') render()
}

async function loadDashboard() {
  state.loading = true
  state.pageError = ''
  if (!state.dashboard.loaded) render()

  if (state.role === 'resident') {
    state.dashboard = { users: [], apartments: [], loaded: true, partialErrors: 0 }
    state.residentApartment = null
    state.residentApartmentError = ''
    state.residentApartmentLoading = true
    try {
      state.residentApartment = await api.apartmentInfo(0)
      await loadHouseholdResidents({ renderAfter: false })
    } catch (error) {
      state.residentApartmentError = error.message
    } finally {
      state.residentApartmentLoading = false
      state.loading = false
      if (state.page === 'overview') render()
    }
    return
  }

  try {
    const [floorResult, users] = await Promise.all([
      loadAllFloors(),
      state.role === 'admin' ? api.users() : Promise.resolve([]),
    ])
    state.dashboard = {
      users,
      apartments: floorResult.apartments,
      loaded: true,
      partialErrors: floorResult.failures,
    }
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.loading = false
    if (state.page === 'overview') render()
  }

  if (state.dashboard.loaded) await loadOverviewMetrics()
}

async function loadFeeManagement() {
  state.loading = true
  state.pageError = ''
  render()
  try {
    const apartments = await getFloor(state.feeFormFloor)
    if (!state.dashboard.loaded) state.dashboard.apartments = apartments
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.loading = false
    if (state.page === 'fees') render()
  }
}

async function loadFeeStatus({ renderStart = true } = {}) {
  state.feeStatusLoading = true
  state.feeStatusError = ''
  if (renderStart) render()
  try {
    state.feeStatus = await api.feeStatus()
  } catch (error) {
    state.feeStatusError = error.message
    state.feeStatus = []
  } finally {
    state.feeStatusLoading = false
    if (state.page === 'fees' || state.page === 'fee-types') render()
  }
}

async function loadResidentApartment({ renderAfter = true } = {}) {
  state.residentApartmentLoading = true
  state.residentApartmentError = ''
  if (renderAfter) render()
  try {
    state.residentApartment = await api.apartmentInfo(0)
  } catch (error) {
    state.residentApartment = null
    state.residentApartmentError = error.message
  } finally {
    state.residentApartmentLoading = false
  }
  if (state.residentApartment) {
    await Promise.all([
      loadHouseholdResidents({ renderAfter: false }),
      loadApartmentFees({ renderAfter: false, apartmentId: 0 }),
      loadApartmentVehicles({ renderAfter: false, apartmentId: 0 }),
    ])
  } else {
    state.householdResidents = []
    state.householdResidentsError = ''
    state.householdResidentsLoading = false
    state.apartmentFees = []
    state.apartmentFeesError = ''
    state.feesLoading = false
    state.vehicles = []
    state.vehiclesError = ''
    state.vehiclesLoading = false
  }
  if (renderAfter) render()
}

async function loadSelectedFloor({ force = false } = {}) {
  const floor = Number(state.selectedFloor)
  state.loading = true
  state.pageError = ''
  render()
  try {
    await getFloor(floor, { force })
    const apartments = state.floors.get(floor) || []
    if (
      state.selectedApartmentId &&
      !apartments.some((item) => Number(item.id) === Number(state.selectedApartmentId))
    ) {
      state.selectedApartmentId = null
      state.apartmentFees = []
      state.apartmentResidents = []
      state.vehicles = []
      state.vehicleRequests = []
    }
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.loading = false
    if (state.selectedApartmentId && (state.page === 'apartments' || state.page === 'ledger')) {
      await Promise.all([
        loadApartmentFees({ renderAfter: false }),
        loadApartmentVehicles({ renderAfter: false }),
        state.role === 'admin' ? loadApartmentResidents({ renderAfter: false }) : Promise.resolve(),
      ])
    }
    if (state.page === 'apartments' || state.page === 'ledger') render()
  }
}

async function loadApartmentFees({
  renderAfter = true,
  apartmentId = state.selectedApartmentId,
} = {}) {
  if (apartmentId === null || apartmentId === undefined || apartmentId === '') return
  state.feesLoading = true
  state.apartmentFeesError = ''
  if (renderAfter) render()
  try {
    state.apartmentFees = await api.apartmentFees(apartmentId)
  } catch (error) {
    state.apartmentFeesError = error.message
    state.apartmentFees = []
  } finally {
    state.feesLoading = false
    if (renderAfter) render()
  }
}

async function loadApartmentVehicles({ renderAfter = true, apartmentId = null } = {}) {
  if (!['admin', 'resident'].includes(state.role)) return
  const targetApartmentId =
    state.role === 'resident' ? 0 : Number(apartmentId ?? state.selectedApartmentId)
  if (
    state.role !== 'resident' &&
    (!Number.isSafeInteger(targetApartmentId) || targetApartmentId <= 0)
  )
    return
  state.vehiclesLoading = true
  state.vehiclesError = ''
  if (renderAfter) render()
  try {
    state.vehicles = await api.vehicles(targetApartmentId)
  } catch (error) {
    state.vehiclesError = error.message
    state.vehicles = []
  } finally {
    state.vehiclesLoading = false
    if (renderAfter) render()
  }
}

async function loadVehicleRequests({ renderAfter = true } = {}) {
  if (state.role !== 'admin') return
  state.vehicleRequestsLoading = true
  state.vehicleRequestsError = ''
  if (renderAfter) render()
  try {
    state.vehicleRequests = await api.vehicleRequests()
  } catch (error) {
    state.vehicleRequestsError = error.message
    state.vehicleRequests = []
  } finally {
    state.vehicleRequestsLoading = false
    if (renderAfter) render()
  }
}

async function loadApartmentResidents({ renderAfter = true } = {}) {
  if (state.role !== 'admin' || !state.selectedApartmentId) return
  const apartmentId = Number(state.selectedApartmentId)
  const token = ++state.apartmentResidentsToken
  state.apartmentResidentsLoading = true
  state.apartmentResidentsError = ''
  if (renderAfter) render()
  try {
    const apartment = (state.floors.get(Number(state.selectedFloor)) || []).find(
      (item) => Number(item.id) === apartmentId,
    )
    const ids = Array.isArray(apartment?.residents) ? apartment.residents : []
    const { residents, failures } = await fetchResidentDetails(ids)
    if (
      token !== state.apartmentResidentsToken ||
      Number(state.selectedApartmentId) !== apartmentId
    )
      return
    state.apartmentResidents = residents
    if (failures.length)
      state.apartmentResidentsError = `Không tải được hồ sơ cư dân mã ${failures.join(', ')}.`
  } catch (error) {
    if (token === state.apartmentResidentsToken) state.apartmentResidentsError = error.message
  } finally {
    if (token === state.apartmentResidentsToken) {
      state.apartmentResidentsLoading = false
      if (renderAfter) render()
    }
  }
}

async function loadHouseholdResidents({ renderAfter = true } = {}) {
  const apartment = state.residentApartment
  if (!apartment) return
  const token = ++state.householdResidentsToken
  state.householdResidentsLoading = true
  state.householdResidentsError = ''
  if (renderAfter) render()
  try {
    const ids = Array.isArray(apartment.residents) ? apartment.residents : []
    const { residents, failures } = await fetchResidentDetails(ids)
    if (token !== state.householdResidentsToken) return
    state.householdResidents = residents
    if (failures.length)
      state.householdResidentsError = `Không tải được hồ sơ cư dân mã ${failures.join(', ')}.`
  } catch (error) {
    if (token === state.householdResidentsToken) state.householdResidentsError = error.message
  } finally {
    if (token === state.householdResidentsToken) {
      state.householdResidentsLoading = false
      if (renderAfter) render()
    }
  }
}

async function loadUsers({ renderStart = true, restoreSearch = false } = {}) {
  const searchWasFocused = restoreSearch || document.activeElement?.id === 'user-search'
  const searchPosition = searchWasFocused
    ? document.querySelector('#user-search')?.selectionStart
    : null
  state.usersLoading = true
  state.pageError = ''
  if (renderStart) render()
  try {
    const [users, roles] = await Promise.all([api.users(state.userFilters), api.roles()])
    state.users = users
    state.roles = roles
  } catch (error) {
    state.pageError = error.message
  } finally {
    state.usersLoading = false
    if (state.page === 'users') {
      render()
      if (searchWasFocused) {
        const search = document.querySelector('#user-search')
        search?.focus()
        if (search && typeof searchPosition === 'number')
          search.setSelectionRange(searchPosition, searchPosition)
      }
    }
  }
}

async function submitProfileEdit(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const password = String(values.get('newPassword') || '')
  const confirmation = String(values.get('confirmPassword') || '')
  state.profileFormError = ''

  if (password.length < 6) {
    state.profileFormError = 'Mật khẩu mới cần có ít nhất 6 ký tự.'
    render()
    return
  }
  if (password !== confirmation) {
    state.profileFormError = 'Mật khẩu xác nhận không khớp.'
    render()
    return
  }

  state.profileFormBusy = true
  render()
  try {
    await api.editUser({ password })
    state.showAccountModal = false
    state.profileEditMode = ''
    state.profileFormBusy = false
    state.role = null
    state.username = ''
    storeSessionUsername('')
    renderLogin('Mật khẩu đã được cập nhật. Vui lòng đăng nhập lại bằng mật khẩu mới.')
  } catch (error) {
    state.profileFormError = error.message
    state.profileFormBusy = false
    if (state.showAccountModal) render()
  }
}

async function handleEditUser(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement) || state.role !== 'admin' || !state.editingUser) return

  const values = new FormData(form)
  const displayName = String(values.get('displayName') || '').trim()
  const password = String(values.get('newPassword') || '')
  const confirmation = String(values.get('confirmPassword') || '')

  if (!displayName && !password) {
    state.userEditFormError = 'Hãy nhập tên hiển thị mới hoặc mật khẩu mới.'
    render()
    return
  }
  if (password && password.length < 6) {
    state.userEditFormError = 'Mật khẩu mới cần có ít nhất 6 ký tự.'
    render()
    return
  }
  if (password && password !== confirmation) {
    state.userEditFormError = 'Mật khẩu xác nhận không khớp.'
    render()
    return
  }

  const targetUsername = String(state.editingUser.username || '').trim()
  const isCurrentUser = targetUsername === state.username
  const payload = { username: targetUsername }
  if (displayName) payload['display-name'] = displayName
  if (password) payload.password = password

  state.userEditFormBusy = true
  state.userEditFormError = ''
  render()
  try {
    await api.editUser(payload)
    state.editingUser = null
    state.userEditFormBusy = false

    if (isCurrentUser && password) {
      state.role = null
      state.username = ''
      storeSessionUsername('')
      renderLogin(
        'Mật khẩu tài khoản hiện tại đã được cập nhật. Vui lòng đăng nhập lại bằng mật khẩu mới.',
      )
      return
    }

    showToast(
      password
        ? `Đã cập nhật tài khoản ${targetUsername}. Người dùng cần đăng nhập lại bằng mật khẩu mới.`
        : `Đã cập nhật tên hiển thị cho tài khoản ${targetUsername}.`,
    )
    await loadUsers({ renderStart: false })
  } catch (error) {
    state.userEditFormError = error.message
  } finally {
    state.userEditFormBusy = false
    if (state.editingUser && state.page === 'users') render()
  }
}

async function handleAction(actionElement, event) {
  const action = actionElement.dataset.action
  if (action === 'open-account-modal') {
    state.showAccountModal = true
    state.profileEditMode = ''
    state.profileFormError = ''
    await loadAccountProfile()
  } else if (action === 'close-account-modal') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.showAccountModal = false
    state.profileEditMode = ''
    state.profileFormError = ''
    render()
  } else if (action === 'edit-profile-password') {
    state.profileEditMode = 'password'
    state.profileFormError = ''
    render()
  } else if (action === 'cancel-profile-edit') {
    state.profileEditMode = ''
    state.profileFormError = ''
    render()
  } else if (action === 'toggle-nav') {
    state.mobileNavOpen = !state.mobileNavOpen
    render()
  } else if (action === 'close-nav') {
    state.mobileNavOpen = false
    render()
  } else if (action === 'logout') {
    if (!window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?')) return
    await api.logout().catch(() => {})
    state.role = null
    state.username = ''
    state.showAccountModal = false
    state.profileEditMode = ''
    state.profileError = ''
    state.editingUser = null
    state.userEditFormError = ''
    state.userEditFormBusy = false
    storeSessionUsername('')
    state.floors.clear()
    state.dashboard.loaded = false
    state.apartmentResidents = []
    state.householdResidents = []
    state.apartmentFees = []
    state.vehicles = []
    state.vehicleRequests = []
    state.activeApartmentTab = 'residents'
    state.showVehicleForm = false
    state.residentApartment = null
    state.selectedApartmentId = null
    state.selectedResident = null
    state.feeStatusDetail = null
    state.feeStatus = []
    state.showCreateResident = false
    state.showEditResident = false
    state.editingResidentId = null
    renderLogin()
  } else if (action === 'retry-page') {
    setPage(state.page)
  } else if (action === 'dismiss-toast') {
    state.toast = null
    render()
  } else if (action === 'show-create-user') {
    state.showCreateUser = true
    state.createUserRole = ''
    state.createUserBelongsTo = ''
    state.userFormError = ''
    render()
  } else if (action === 'close-user-modal') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.showCreateUser = false
    state.createUserRole = ''
    state.createUserBelongsTo = ''
    render()
  } else if (action === 'create-account-for-resident') {
    const residentId = Number(actionElement.dataset.id)
    if (state.role !== 'admin' || !Number.isSafeInteger(residentId) || residentId <= 0) return
    state.showCreateUser = true
    state.createUserRole = 'resident'
    state.createUserBelongsTo = String(residentId)
    state.userFormError = ''
    setPage('users')
  } else if (action === 'refresh-users') {
    await loadUsers()
  } else if (action === 'edit-user') {
    if (state.role !== 'admin') return
    const username = actionElement.dataset.username
    const user = state.users.find((item) => String(item.username || '') === username)
    if (!user) return
    state.editingUser = user
    state.userEditFormError = ''
    state.userEditFormBusy = false
    render()
  } else if (action === 'close-edit-user-modal' || action === 'cancel-edit-user') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.editingUser = null
    state.userEditFormError = ''
    state.userEditFormBusy = false
    render()
  } else if (action === 'delete-user') {
    const username = actionElement.dataset.username
    if (
      !window.confirm(
        `Xóa tài khoản “${username}”? Tài khoản sẽ không thể đăng nhập sau khi bị xóa.`,
      )
    )
      return
    state.actionBusy = `user-${username}`
    render()
    try {
      await api.deleteUser(username)
      showToast(`Đã xóa tài khoản ${username}.`)
      await loadUsers()
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
    }
  } else if (action === 'step-floor') {
    const step = Number(actionElement.dataset.step)
    if (Number.isInteger(step)) await updateSelectedFloor(state.selectedFloor + step)
  } else if (action === 'toggle-floor-apartments') {
    const items = state.floors.get(Number(state.feeFormFloor)) || []
    const allSelected =
      items.length > 0 && items.every((item) => state.selectedApartmentIds.has(Number(item.id)))
    items.forEach((item) =>
      allSelected
        ? state.selectedApartmentIds.delete(Number(item.id))
        : state.selectedApartmentIds.add(Number(item.id)),
    )
    render()
  } else if (action === 'select-apartment') {
    state.selectedApartmentId = Number(actionElement.dataset.id)
    state.selectedFeeNames.clear()
    state.apartmentFees = []
    state.apartmentFeesError = ''
    state.apartmentResidents = []
    state.apartmentResidentsError = ''
    state.vehicles = []
    state.vehiclesError = ''
    state.activeApartmentTab = 'residents'
    state.selectedResident = null
    await Promise.all([
      loadApartmentFees({ renderAfter: false }),
      loadApartmentVehicles({ renderAfter: false }),
      state.role === 'admin' ? loadApartmentResidents({ renderAfter: false }) : Promise.resolve(),
    ])
    render()
  } else if (action === 'refresh-apartment') {
    state.selectedFeeNames.clear()
    await Promise.all([
      loadApartmentFees({ renderAfter: false }),
      loadApartmentVehicles({ renderAfter: false }),
      state.role === 'admin' ? loadApartmentResidents({ renderAfter: false }) : Promise.resolve(),
    ])
    render()
  } else if (action === 'select-apartment-tab') {
    const tab = actionElement.dataset.tab
    if (['residents', 'fees', 'vehicles'].includes(tab)) {
      state.activeApartmentTab = tab
      render()
    }
  } else if (action === 'refresh-apartment-fees') {
    state.selectedFeeNames.clear()
    await loadApartmentFees({
      apartmentId: state.role === 'resident' ? 0 : state.selectedApartmentId,
    })
  } else if (action === 'refresh-apartment-vehicles') {
    await loadApartmentVehicles({
      apartmentId: state.role === 'resident' ? 0 : state.selectedApartmentId,
    })
  } else if (action === 'refresh-vehicle-requests') {
    await loadVehicleRequests()
  } else if (action === 'refresh-fee-status') {
    await loadFeeStatus()
  } else if (action === 'open-fee-status-detail') {
    state.feeStatusDetail = actionElement.dataset.name
    render()
  } else if (action === 'close-fee-status-detail') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.feeStatusDetail = null
    render()
  } else if (action === 'delete-fee-status') {
    const name = actionElement.dataset.name
    if (!name) return
    const confirmed = window.confirm(
      `Xóa khoản thu "${name}" ở tất cả căn hộ? Thao tác này không thể hoàn tác.`,
    )
    if (!confirmed) return
    const deleteKey = `delete-fee-status-${name}`
    state.actionBusy = deleteKey
    render()
    try {
      await api.deleteFee(name)
      state.feeStatusDetail = null
      showToast(`Đã xóa khoản thu "${name}".`)
      await loadFeeStatus({ renderStart: false })
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
      if (state.page === 'fees' || state.page === 'fee-types') render()
    }
  } else if (action === 'refresh-resident-apartment') {
    await loadResidentApartment()
  } else if (action === 'show-vehicle-form') {
    if (state.role === 'admin' && !state.selectedApartmentId) return
    if (state.role === 'resident' && !state.residentApartment) return
    state.vehicleFormError = ''
    state.showVehicleForm = true
    render()
  } else if (action === 'close-vehicle-form') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.showVehicleForm = false
    state.vehicleFormError = ''
    render()
  } else if (action === 'delete-vehicle') {
    if (state.role !== 'admin') return
    const vehicleId = Number(actionElement.dataset.id)
    if (!Number.isSafeInteger(vehicleId) || vehicleId <= 0) return
    if (!window.confirm('Xóa phương tiện này khỏi căn hộ? Thao tác này không thể hoàn tác.')) return
    state.actionBusy = `vehicle-${vehicleId}`
    render()
    try {
      await api.approveVehicle({ id: vehicleId, approve: false })
      showToast('Đã xóa phương tiện khỏi hệ thống.')
      await loadApartmentVehicles({ renderAfter: false })
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
      render()
    }
  } else if (action === 'approve-vehicle-request' || action === 'reject-vehicle-request') {
    if (state.role !== 'admin') return
    const requestId = Number(actionElement.dataset.id)
    if (!Number.isSafeInteger(requestId) || requestId <= 0) return
    const approve = action === 'approve-vehicle-request'
    if (!approve && !window.confirm('Từ chối và xóa yêu cầu đăng ký phương tiện này?')) return
    state.actionBusy = `vehicle-request-${requestId}`
    render()
    try {
      await api.approveVehicle({ id: requestId, approve })
      showToast(approve ? 'Đã duyệt yêu cầu phương tiện.' : 'Đã từ chối yêu cầu phương tiện.')
      await loadVehicleRequests({ renderAfter: false })
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
      render()
    }
  } else if (action === 'show-create-resident') {
    if (state.role !== 'admin' || !state.selectedApartmentId) return
    const hasResidents = state.apartmentResidents.length > 0
    state.residentFormDraft = emptyResidentDraft(
      state.selectedApartmentId,
      hasResidents ? '' : 'owner',
    )
    state.residentFormError = ''
    state.showCreateResident = true
    state.showEditResident = false
    state.editingResidentId = null
    render()
  } else if (action === 'edit-resident') {
    if (state.role !== 'admin') return
    const id = Number(actionElement.dataset.id)
    if (!Number.isSafeInteger(id) || id <= 0) return
    const resident = currentResidentList().find((item) => Number(item.id) === id)
    if (!resident) return
    state.residentFormDraft = residentDraftFrom(resident)
    state.residentFormError = ''
    state.editingResidentId = id
    state.showCreateResident = false
    state.showEditResident = true
    state.selectedResident = null
    render()
  } else if (action === 'close-resident-modal') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.showCreateResident = false
    state.showEditResident = false
    state.editingResidentId = null
    state.residentFormError = ''
    render()
  } else if (action === 'open-resident-detail') {
    const id = Number(actionElement.dataset.id)
    const resident = currentResidentList().find((item) => Number(item.id) === id)
    if (resident) {
      state.selectedResident = resident
      render()
    }
  } else if (action === 'close-resident-detail') {
    if (
      actionElement.classList.contains('modal-backdrop') &&
      actionElement.querySelector('[data-modal-content]')?.contains(event.target)
    )
      return
    state.selectedResident = null
    render()
  } else if (action === 'retry-apartment-residents') {
    await loadApartmentResidents()
  } else if (action === 'retry-household-residents') {
    await loadHouseholdResidents()
  } else if (action === 'select-all-unpaid-fees') {
    const selectedFees = state.apartmentFees.filter((fee) => state.selectedFeeNames.has(fee.name))
    if (selectedFees.some((fee) => Boolean(fee.paid))) {
      showToast(
        'Không thể trộn khoản đã thu và chưa thu. Hãy bỏ chọn nhóm hiện tại trước.',
        'error',
      )
      return
    }
    state.apartmentFees
      .filter((fee) => !fee.paid)
      .forEach((fee) => {
        state.selectedFeeNames.add(fee.name)
      })
    render()
  } else if (action === 'clear-fee-selection') {
    state.selectedFeeNames.clear()
    render()
  } else if (action === 'bulk-update-fees') {
    if (state.role !== 'accountant' || state.actionBusy === 'bulk-fees') return
    const selectedFees = state.apartmentFees.filter((fee) => state.selectedFeeNames.has(fee.name))
    if (!selectedFees.length) return
    const statuses = new Set(selectedFees.map((fee) => Boolean(fee.paid)))
    if (statuses.size !== 1) {
      showToast(
        'Không thể xử lý đồng thời khoản đã thu và chưa thu. Hãy chọn lại các khoản cùng trạng thái.',
        'error',
      )
      return
    }
    const targetPaid = !selectedFees[0].paid
    const totalAmount = selectedFees.reduce((total, fee) => total + Number(fee.amount || 0), 0)
    const actionLabel = targetPaid ? 'xác nhận đã thu' : 'hoàn tác trạng thái đã thu'
    if (
      !window.confirm(
        `Bạn có chắc muốn ${actionLabel} ${selectedFees.length} khoản thu với tổng số tiền ${money(totalAmount)}?`,
      )
    )
      return

    state.actionBusy = 'bulk-fees'
    render()
    let updatedCount = 0
    let updateError = null
    try {
      // The existing backend endpoint updates one fee name per request.
      // Send sequential requests so a failure can be reported with an exact count.
      for (const fee of selectedFees) {
        try {
          await api.updateFeeStatus({
            name: fee.name,
            apartmentId: state.selectedApartmentId,
            paid: targetPaid,
          })
          updatedCount += 1
        } catch (error) {
          updateError = error
          break
        }
      }
      state.selectedFeeNames.clear()
      await loadApartmentFees({ renderAfter: false })
      if (updateError) {
        showToast(
          updatedCount
            ? `Đã cập nhật ${updatedCount}/${selectedFees.length} khoản. Các khoản còn lại chưa được cập nhật: ${updateError.message}`
            : updateError.message,
          'error',
        )
      } else {
        showToast(
          targetPaid
            ? `Đã xác nhận thu ${updatedCount} khoản, tổng ${money(totalAmount)}.`
            : `Đã hoàn tác ${updatedCount} khoản thu.`,
        )
      }
    } finally {
      state.actionBusy = ''
      if (state.page === 'ledger' || state.page === 'apartments') render()
    }
  } else if (action === 'toggle-paid') {
    state.selectedFeeNames.clear()
    const name = actionElement.dataset.name
    const paid = actionElement.dataset.paid === 'true'
    const key = `${name}-${state.selectedApartmentId}`
    state.actionBusy = key
    render()
    try {
      await api.updateFeeStatus({ name, apartmentId: state.selectedApartmentId, paid })
      showToast(
        paid
          ? `Đã cập nhật trạng thái “${name}” thành đã thu.`
          : `Đã hoàn tác trạng thái “${name}”.`,
      )
      await loadApartmentFees({ renderAfter: false })
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      state.actionBusy = ''
      if (state.page === 'ledger' || state.page === 'apartments') render()
    }
  } else if (action === 'jump-floor') {
    state.selectedFloor = Number(actionElement.dataset.floor)
    state.selectedApartmentId = null
    setPage(state.role === 'accountant' ? 'ledger' : 'apartments')
  }
}

async function handleCreateVehicle(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const type = String(values.get('vehicleType') || '').trim()
  const licensePlate = String(values.get('vehicleLicensePlate') || '').trim()
  const brand = String(values.get('vehicleBrand') || '').trim()
  const manufacturedYearValue = String(values.get('vehicleManufacturedYear') || '').trim()
  const apartmentId =
    state.role === 'resident'
      ? Number(state.residentApartment?.id)
      : Number(state.selectedApartmentId)
  const currentYear = new Date().getFullYear()
  const manufacturedYear = manufacturedYearValue ? Number(manufacturedYearValue) : null

  if (!['bike', 'motorbike', 'car'].includes(type)) {
    state.vehicleFormError = 'Vui lòng chọn loại phương tiện hợp lệ.'
    render()
    return
  }
  if (!Number.isSafeInteger(apartmentId) || apartmentId <= 0) {
    state.vehicleFormError = 'Không xác định được căn hộ cần đăng ký phương tiện.'
    render()
    return
  }
  if (
    manufacturedYearValue &&
    (!Number.isSafeInteger(manufacturedYear) ||
      manufacturedYear < 1886 ||
      manufacturedYear > currentYear + 1)
  ) {
    state.vehicleFormError = `Năm sản xuất phải nằm trong khoảng 1886–${currentYear + 1}.`
    render()
    return
  }

  const payload = { apartment: apartmentId, type }
  if (licensePlate) payload['license-plate'] = licensePlate
  if (brand) payload.brand = brand
  if (manufacturedYear !== null) payload['manufactured-year'] = manufacturedYear

  state.vehicleFormBusy = true
  state.vehicleFormError = ''
  render()
  try {
    await api.requestVehicleAddition(payload)
    state.showVehicleForm = false
    state.vehicleFormBusy = false
    showToast(
      state.role === 'admin'
        ? 'Đã thêm phương tiện vào căn hộ.'
        : 'Đã gửi yêu cầu đăng ký phương tiện. Vui lòng chờ Ban quản lý xét duyệt.',
    )
    await Promise.all([
      loadApartmentVehicles({ renderAfter: false }),
      state.role === 'admin' ? loadVehicleRequests({ renderAfter: false }) : Promise.resolve(),
    ])
  } catch (error) {
    state.vehicleFormBusy = false
    state.vehicleFormError = error.message
  }
  render()
}

async function handleCreateFee(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const name = String(values.get('name') || '').trim()
  const dueOn = String(values.get('dueOn') || '')
  const bulkFee = Boolean(state.feeFormDraft.bulk)
  if (!name || !dueOn) {
    state.feeFormError = 'Vui lòng nhập tên khoản thu và hạn nộp.'
    render()
    return
  }
  if (state.feeStatus.some((fee) => fee.name === name)) {
    state.feeFormError = 'Tên khoản thu đã tồn tại. Hãy dùng tên khác để phân biệt đợt thu.'
    render()
    const nameInput = document.querySelector('#create-fee-form input[name="name"]')
    nameInput?.setAttribute('aria-invalid', 'true')
    nameInput?.setAttribute('aria-describedby', 'fee-form-error')
    nameInput?.focus()
    return
  }
  const dueTimestamp = Math.floor(new Date(`${dueOn}T23:59:59`).getTime() / 1000)
  if (!Number.isFinite(dueTimestamp)) {
    state.feeFormError = 'Ngày hạn nộp không hợp lệ.'
    render()
    return
  }

  if (bulkFee) {
    const inputFile = values.get('content')
    const csvFile = inputFile instanceof File && inputFile.size ? inputFile : state.feeFormCsvFile
    if (!(csvFile instanceof File) || !csvFile.size) {
      state.feeFormError = 'Vui lòng chọn tệp CSV hợp lệ.'
      render()
      return
    }
    const payload = new FormData()
    payload.append('name', name)
    payload.append('content', csvFile)
    payload.append('due-date', String(dueTimestamp))
    state.formBusy = true
    state.feeFormError = ''
    render()
    try {
      await api.bulkCreateFees(payload)
      state.feeFormScope = 'all'
      state.selectedApartmentIds.clear()
      state.feeFormCsvFile = null
      state.feeFormDraft = {
        name: '',
        amount: '',
        dueOn: localDateInput(new Date(Date.now() + 7 * 86400000)),
        optional: false,
        bulk: false,
      }
      showToast(`Đã nhập khoản thu “${name}” từ CSV.`)
      await loadFeeStatus({ renderStart: false })
    } catch (error) {
      state.feeFormError =
        error.status === 400
          ? 'Không thể nhập CSV. Hãy kiểm tra tên khoản thu chưa tồn tại và mỗi dòng có dạng CCCD,số_tiền với CCCD có trong hệ thống.'
          : error.message
    } finally {
      state.formBusy = false
      if (state.page === 'fees') render()
    }
    return
  }

  const amount = Number(values.get('amount'))
  const selectedIds = [...form.querySelectorAll('input[name="apartmentIds"]:checked')].map((item) =>
    Number(item.value),
  )
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    state.feeFormError = 'Vui lòng nhập số tiền hợp lệ.'
    render()
    return
  }
  if (state.feeFormScope === 'selected' && selectedIds.length === 0) {
    state.feeFormError = 'Hãy chọn ít nhất một căn hộ để áp dụng khoản thu.'
    render()
    return
  }
  const payload = {
    name,
    amount,
    optional: values.has('optional'),
    'due-on': dueTimestamp,
    ...(state.feeFormScope === 'selected' ? { for: selectedIds } : {}),
  }
  state.formBusy = true
  state.feeFormError = ''
  render()
  try {
    await api.createFee(payload)
    state.feeFormScope = 'all'
    state.selectedApartmentIds.clear()
    state.feeFormCsvFile = null
    state.feeFormDraft = {
      name: '',
      amount: '',
      dueOn: localDateInput(new Date(Date.now() + 7 * 86400000)),
      optional: false,
      bulk: false,
    }
    showToast(`Đã tạo khoản thu “${name}” thành công.`)
    await loadFeeStatus({ renderStart: false })
  } catch (error) {
    state.feeFormError =
      error.status === 400
        ? 'Không thể tạo khoản thu. Hãy kiểm tra tên chưa tồn tại, số tiền, hạn nộp và căn hộ áp dụng.'
        : error.message
  } finally {
    state.formBusy = false
    if (state.page === 'fees') render()
  }
}

async function handleCreateUser(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const username = String(values.get('username') || '').trim()
  const displayName = String(values.get('displayName') || '').trim()
  const password = String(values.get('password') || '')
  const role = String(values.get('role') || '').toLowerCase()
  const belongsToRaw = String(values.get('belongsTo') || '').trim()
  state.createUserBelongsTo = belongsToRaw
  const belongsTo = belongsToRaw ? Number(belongsToRaw) : null
  const validResidentLink =
    role !== 'resident' || (Number.isSafeInteger(belongsTo) && belongsTo > 0)
  if (
    !username ||
    !displayName ||
    password.length < 6 ||
    !['admin', 'accountant', 'resident'].includes(role) ||
    !validResidentLink
  ) {
    state.userFormError =
      role === 'resident' && !validResidentLink
        ? 'Tài khoản Cư dân cần mã hồ sơ cư dân hợp lệ đã tồn tại trong cơ sở dữ liệu.'
        : 'Vui lòng kiểm tra lại thông tin và chọn vai trò hợp lệ.'
    render()
    return
  }
  state.formBusy = true
  state.userFormError = ''
  render()
  try {
    await api.createUser({
      username,
      password,
      'display-name': displayName,
      role,
      'belongs-to': role === 'resident' ? belongsTo : null,
    })
    state.showCreateUser = false
    state.createUserRole = ''
    state.createUserBelongsTo = ''
    showToast(`Đã tạo tài khoản ${username}.`)
    await loadUsers()
  } catch (error) {
    state.userFormError =
      error.status === 409 ? 'Tên đăng nhập đã được sử dụng. Hãy chọn tên khác.' : error.message
  } finally {
    state.formBusy = false
    if (state.page === 'users') render()
  }
}

async function ensureAdminSession(action = 'thêm cư dân') {
  const session = await api.role()
  const role = String(session?.role || '').toLowerCase()
  if (role === 'admin') return true
  state.role = ['admin', 'accountant', 'resident'].includes(role) ? role : null
  state.showCreateResident = false
  state.showEditResident = false
  state.editingResidentId = null
  state.apartmentResidents = []
  state.apartmentResidentsError = ''
  state.selectedApartmentId = null
  state.selectedResident = null
  state.pageError = `Phiên đăng nhập hiện tại không phải tài khoản Admin. Vui lòng đăng nhập lại bằng tài khoản Admin để ${action}.`
  return false
}

async function handleCreateResident(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const name = String(values.get('residentName') || '').trim()
  const gender = Number(values.get('residentGender'))
  const dateOfBirth = dateInputToUnix(values.get('residentDob'))
  const movedIn = dateInputToUnix(values.get('residentMovedIn'))
  const citizenId = String(values.get('residentCitizenId') || '').trim()
  const relation = String(values.get('residentRelation') || '').trim()
  const apartment = Number(state.residentFormDraft.apartmentId)
  if (
    !name ||
    !Number.isInteger(gender) ||
    ![0, 1].includes(gender) ||
    !RESIDENT_RELATIONS.some((item) => item.value === relation) ||
    dateOfBirth === null ||
    movedIn === null ||
    !Number.isSafeInteger(apartment) ||
    apartment <= 0
  ) {
    state.residentFormError =
      'Vui lòng nhập đầy đủ họ tên, giới tính, quan hệ, ngày sinh và ngày vào hợp lệ.'
    render()
    return
  }
  state.residentFormBusy = true
  state.residentFormError = ''
  render()
  try {
    if (!(await ensureAdminSession())) return
    await api.createResident({
      name,
      gender,
      'date-of-birth': dateOfBirth,
      'moved-in': movedIn,
      'citizen-id': citizenId || null,
      relation,
      apartment,
    })
    state.showCreateResident = false
    state.residentFormDraft = emptyResidentDraft(apartment)
    showToast(`Đã thêm cư dân ${name}.`)
    await getFloor(state.selectedFloor, { force: true }).catch(() => {})
    await loadApartmentResidents({ renderAfter: false })
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      state.residentFormError = 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại quan hệ và CCCD.'
    } else if (error instanceof ApiError && error.status >= 500) {
      state.residentFormError =
        'Máy chủ không thể tạo hồ sơ. Phiên đăng nhập có thể đã thay đổi; vui lòng đăng nhập lại bằng tài khoản Admin.'
    } else {
      state.residentFormError = error.message
    }
  } finally {
    state.residentFormBusy = false
    if (state.page === 'apartments') render()
  }
}

async function handleEditResident(event) {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  const values = new FormData(form)
  const id = Number(state.editingResidentId)
  const name = String(values.get('residentName') || '').trim()
  const gender = Number(values.get('residentGender'))
  const dateOfBirth = dateInputToUnix(values.get('residentDob'))
  const movedIn = dateInputToUnix(values.get('residentMovedIn'))
  const citizenId = String(values.get('residentCitizenId') || '').trim()
  const relation = String(values.get('residentRelation') || '').trim()
  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    !name ||
    !Number.isInteger(gender) ||
    ![0, 1].includes(gender) ||
    !RESIDENT_RELATIONS.some((item) => item.value === relation) ||
    dateOfBirth === null ||
    movedIn === null
  ) {
    state.residentFormError =
      'Vui lòng nhập đầy đủ họ tên, giới tính, quan hệ, ngày sinh và ngày vào hợp lệ.'
    render()
    return
  }
  state.residentFormBusy = true
  state.residentFormError = ''
  render()
  try {
    if (!(await ensureAdminSession('sửa cư dân'))) return
    await api.editResident({
      id,
      name,
      gender,
      'date-of-birth': dateOfBirth,
      'moved-in': movedIn,
      'citizen-id': citizenId || null,
      relation,
    })
    const apartment = Number(state.selectedApartmentId)
    state.showEditResident = false
    state.editingResidentId = null
    state.residentFormDraft = emptyResidentDraft(apartment)
    showToast(`Đã cập nhật hồ sơ cư dân ${name}.`)
    await getFloor(state.selectedFloor, { force: true }).catch(() => {})
    await loadApartmentResidents({ renderAfter: false })
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      state.residentFormError =
        'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại quan hệ, CCCD và ngày tháng.'
    } else if (error instanceof ApiError && error.status === 404) {
      state.residentFormError = 'Không tìm thấy hồ sơ cư dân cần sửa. Danh sách có thể đã thay đổi.'
    } else if (error instanceof ApiError && error.status >= 500) {
      state.residentFormError =
        'Máy chủ không thể cập nhật hồ sơ. Phiên đăng nhập có thể đã thay đổi; vui lòng đăng nhập lại bằng tài khoản Admin.'
    } else {
      state.residentFormError = error.message
    }
  } finally {
    state.residentFormBusy = false
    if (state.page === 'apartments') render()
  }
}

function normalizeFloorInput(value, fallback) {
  const raw = String(value ?? '').trim()
  if (!/^\d+$/.test(raw)) return fallback
  return Math.min(TOTAL_FLOORS, Math.max(1, Number(raw)))
}

async function updateSelectedFloor(value) {
  const floor = normalizeFloorInput(value, state.selectedFloor)
  const input = document.querySelector('#floor-select')
  if (floor === state.selectedFloor) {
    if (input) input.value = String(state.selectedFloor)
    return
  }
  state.selectedFloor = floor
  state.selectedApartmentId = null
  state.apartmentFees = []
  state.apartmentFeesError = ''
  state.apartmentResidents = []
  state.apartmentResidentsError = ''
  state.selectedResident = null
  await loadSelectedFloor()
}

function handleInputChange(event) {
  const target = event.target
  if (target instanceof HTMLInputElement && target.hasAttribute('data-fee-select')) {
    const feeName = target.dataset.feeSelect
    const fee = state.apartmentFees.find((item) => item.name === feeName)
    if (!fee || state.role !== 'accountant') return
    if (target.checked) {
      const selectedFees = state.apartmentFees.filter((item) =>
        state.selectedFeeNames.has(item.name),
      )
      const selectedStatus = selectedFees.length ? Boolean(selectedFees[0].paid) : null
      if (selectedStatus !== null && selectedStatus !== Boolean(fee.paid)) {
        showToast(
          'Không thể trộn khoản đã thu và chưa thu. Hãy bỏ chọn nhóm hiện tại trước.',
          'error',
        )
        return
      }
      state.selectedFeeNames.add(feeName)
    } else {
      state.selectedFeeNames.delete(feeName)
    }
    render()
    return
  }
  updateResidentDraft(target)
  if (target.name === 'role' && state.showCreateUser) {
    state.createUserRole = String(target.value || '').toLowerCase()
    const residentField = document.querySelector('#resident-account-link-field')
    const residentInput = residentField?.querySelector('input[name="belongsTo"]')
    const showResidentField = state.createUserRole === 'resident'
    if (residentField) residentField.hidden = !showResidentField
    if (residentInput) {
      residentInput.required = showResidentField
      if (!showResidentField) {
        residentInput.value = ''
        state.createUserBelongsTo = ''
      }
    }
  }
  if (target.name === 'belongsTo') state.createUserBelongsTo = target.value
  if (target.id === 'floor-select') {
    const floor = normalizeFloorInput(target.value, state.selectedFloor)
    target.value = String(floor)
    updateSelectedFloor(floor)
  }
  if (['name', 'amount', 'dueOn'].includes(target.name))
    state.feeFormDraft[target.name] = target.value
  if (target.name === 'optional') state.feeFormDraft.optional = target.checked
  if (target.name === 'feeMode') {
    state.feeFormDraft.bulk = target.value === 'csv'
    if (!state.feeFormDraft.bulk) state.feeFormCsvFile = null
    state.feeFormError = ''
    render()
  }
  if (target.name === 'content' && target instanceof HTMLInputElement)
    state.feeFormCsvFile = target.files?.[0] ?? null
  if (target.name === 'scope') {
    state.feeFormScope = target.value
    if (target.value === 'selected') {
      getFloor(state.feeFormFloor)
        .then(() => render())
        .catch((error) => {
          state.pageError = error.message
          render()
        })
    } else render()
  }
  if (target.name === 'feeFloor') {
    state.feeFormFloor = Number(target.value)
    state.selectedApartmentIds.clear()
    getFloor(state.feeFormFloor, { force: true })
      .then(() => render())
      .catch((error) => {
        state.pageError = error.message
        render()
      })
  }
  if (target.name === 'apartmentIds') {
    const id = Number(target.value)
    if (target.checked) state.selectedApartmentIds.add(id)
    else state.selectedApartmentIds.delete(id)
    const count = document.querySelector('.selection-toolbar span')
    if (count) count.textContent = `${state.selectedApartmentIds.size} căn hộ đã chọn`
  }
  if (target.id === 'user-role-filter') {
    state.userFilters.role = target.value
    loadUsers()
  }
}

function handleTextInput(event) {
  const target = event.target
  updateResidentDraft(target)
  if (['name', 'amount', 'dueOn'].includes(target.name))
    state.feeFormDraft[target.name] = target.value
  if (target.name === 'content' && target instanceof HTMLInputElement)
    state.feeFormCsvFile = target.files?.[0] ?? null
  if (target.id === 'user-search') {
    state.userFilters.username = target.value
    window.clearTimeout(handleTextInput.searchTimer)
    handleTextInput.searchTimer = window.setTimeout(
      () => loadUsers({ renderStart: false, restoreSearch: true }),
      320,
    )
  }
  if (target.id === 'fee-status-search') {
    state.feeStatusQuery = target.value
    const position = target.selectionStart
    render()
    const search = document.querySelector('#fee-status-search')
    search?.focus()
    if (search && typeof position === 'number') search.setSelectionRange(position, position)
  }
}

function bindAppEvents() {
  appRoot.addEventListener('click', async (event) => {
    const pageElement = event.target.closest('[data-page]')
    if (pageElement) {
      event.preventDefault()
      const nextPage = pageElement.dataset.page
      if (nextPage && nextPage !== state.page) setPage(nextPage)
      return
    }
    const actionElement = event.target.closest('[data-action]')
    if (actionElement) await handleAction(actionElement, event)
  })
  appRoot.addEventListener('change', handleInputChange)
  appRoot.addEventListener('input', handleTextInput)
  appRoot.addEventListener('submit', (event) => {
    if (event.target.id === 'create-fee-form') handleCreateFee(event)
    if (event.target.id === 'create-user-form') handleCreateUser(event)
    if (event.target.id === 'profile-password-form') submitProfileEdit(event)
    if (event.target.id === 'edit-user-form') handleEditUser(event)
    if (event.target.id === 'create-resident-form') handleCreateResident(event)
    if (event.target.id === 'edit-resident-form') handleEditResident(event)
    if (event.target.id === 'vehicle-request-form') handleCreateVehicle(event)
  })
  appRoot.addEventListener('keydown', (event) => {
    if (focusManager.trap(event)) return
    const tab = event.target.closest('[role="tab"]')
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const tabs = [...tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]')]
      const index = tabs.indexOf(tab)
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? tabs.length - 1
            : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
      const id = tabs[next].id
      handleAction(tabs[next], event)
      document.getElementById(id)?.focus()
      return
    }
    if (event.key === 'Enter' && event.target?.dataset?.action === 'open-resident-detail') {
      event.preventDefault()
      handleAction(event.target, event)
      return
    }
    if (event.key === 'Escape') {
      const dialog = [...appRoot.querySelectorAll('[role="dialog"]')].at(-1)
      const close = dialog?.querySelector('button[data-action^="close-"]')
      if (close) {
        event.preventDefault()
        handleAction(close, event)
      } else if (state.mobileNavOpen) {
        state.mobileNavOpen = false
        render()
      }
    }
  })
  window.addEventListener('bluemoon:unauthorized', () => {
    state.role = null
    state.showAccountModal = false
    state.profileEditMode = ''
    state.profileFormError = ''
    state.editingUser = null
    state.userEditFormError = ''
    state.dashboard.loaded = false
    state.floors.clear()
    renderLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
  })
}

function render() {
  if (!state.role) {
    renderLogin()
    return
  }
  renderShell()
}

bindAppEvents()
loadSession()
