import { CONFIG, ELEMENTS } from './constants'
import { Ayar } from './paylasim'

export default class Storage {
	private static API_CACHE: string | null

	public static restoreConfigs(): void {
		// The idea is to sync the saved settings with the text inputs at startup
		Storage.getApiKey()
		Storage.getProjectName()
		Storage.getMachineName()
	}

	public static async saveSecureKey(): Promise<void> {
		const userInput = document.getElementById(ELEMENTS.API_KEY_INPUT) as HTMLInputElement
		const errorMessage = document.getElementById(ELEMENTS.INPUT_ERROR_MESSAGE)

		//* MAC bug fix: can't read input as password.
		userInput.type = 'text'
		// Hisar Kapisi: bosluk ve kopyalanan tirnaklar temizlenir
		const key = (userInput.value || '').trim().replace(/^["']+|["']+$/g, '')
		userInput.type = 'password'

		// API keys *can* start with waka_
		const re = /^(waka_)?[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/i
		// Hisar Kapisi anahtarlari: hkz_ + en az 20 harf/rakam/-/_ (anahtar_ver.py uretir)
		const reHisar = /^hkz_[A-Za-z0-9_-]{20,}$/

		if (!key.length || !(re.test(key) || reHisar.test(key))) {
			userInput.setAttribute('invalid', 'true')
			errorMessage.textContent = 'Anahtar geçersiz'
			return
		}

		userInput.removeAttribute('invalid')
		errorMessage.textContent = ''

		//* Visual feedback that the key saved
		userInput.setAttribute('valid', 'true')
		setTimeout(() => {
			userInput.removeAttribute('valid')
		}, 1500)

		Storage.API_CACHE = key
		localStorage.setItem(CONFIG.STORAGE_API_KEY, key.trim())
		Ayar.yaz({ anahtar: key.trim() }) // arka plan sureci de okusun
	}

	public static getApiKey(): string {
		// v2: anahtar ortak dosyada; v1'den kalan (yalniz panelin localStorage'inda) anahtar bir kez tasinir
		const dosyadaki = Ayar.oku().anahtar
		const eski = localStorage.getItem(CONFIG.STORAGE_API_KEY)
		if (!dosyadaki && eski) Ayar.yaz({ anahtar: eski })
		const secureKey = dosyadaki || eski
		Storage.API_CACHE = secureKey

		// Always sync the api key value
		const userInput = document.getElementById(ELEMENTS.API_KEY_INPUT) as HTMLInputElement
		if (userInput && secureKey) userInput.value = secureKey

		return secureKey
	}

	public static saveIsEnabled(): void {
		const checkbox = document.getElementById(
			ELEMENTS.EXTENSION_ENABLED_CHECKBOX
		) as HTMLInputElement
		const isEnabled = checkbox.checked

		console.log(`[Hisar] Extension ${isEnabled ? 'enabled' : 'disabled'}`)
		localStorage.setItem(CONFIG.STORAGE_PLUGIN_ENABLED, isEnabled.toString())
		Ayar.yaz({ acik: isEnabled })
	}

	public static isExtensionEnabled(): boolean {
		const dosya = Ayar.oku().acik
		const keyValue = localStorage.getItem(CONFIG.STORAGE_PLUGIN_ENABLED)
		const isEnabled = typeof dosya === 'boolean' ? dosya : keyValue === null ? true : JSON.parse(keyValue)

		// Always sync the checkbox value
		const checkbox = document.getElementById(
			ELEMENTS.EXTENSION_ENABLED_CHECKBOX
		) as HTMLInputElement

		if (checkbox) checkbox.checked = isEnabled

		return isEnabled
	}

	public static saveProjectName(): void {
		const projectInput = document.getElementById(ELEMENTS.API_PROJECTNAME) as HTMLInputElement
		const projectName = projectInput?.value?.trim()

		if (!projectName) {
			console.log('[Hisar] Cleared project name')
			projectInput.value = ''
			localStorage.removeItem(CONFIG.STORAGE_PROJECTNAME)
			return
		}

		console.log(`[Hisar] Saving project name: "${projectName}"`)
		localStorage.setItem(CONFIG.STORAGE_PROJECTNAME, projectName)
	}

	public static getProjectName(): string | null {
		console.log('[Hisar] Requesting project name...')

		const projectValue = localStorage.getItem(CONFIG.STORAGE_PROJECTNAME)
		const project = projectValue?.length ? projectValue : null

		// Always sync the input value
		const input = document.getElementById(ELEMENTS.API_PROJECTNAME) as HTMLInputElement
		if (input && project) input.value = project

		return project
	}

	public static getMachineName(): string | null {
		console.log('[Hisar] Requesting machine name...')

		const machineValue = localStorage.getItem(CONFIG.STORAGE_MACHINE)
		const machine = machineValue?.length ? machineValue : null

		// Always sync the input value
		const input = document.getElementById(ELEMENTS.API_HOSTNAME) as HTMLInputElement
		if (input && machine) input.value = machine

		console.log('[Hisar] Machine name:', machine)
		return machine
	}

	private static saveMachine(): void {
		const machineInput = document.getElementById(ELEMENTS.API_HOSTNAME) as HTMLInputElement
		const machineName = machineInput?.value?.trim()

		if (!machineName) return

		console.log(`[Hisar] Saving machine name as "${machineName}"`)
		localStorage.setItem(CONFIG.STORAGE_MACHINE, machineName)
	}

	public static manageStorage(shouldReset: boolean = false): void {
		if (shouldReset) {
			console.log('[Hisar] Resetting configuration...')

			localStorage.removeItem(CONFIG.STORAGE_MACHINE)
			localStorage.removeItem(CONFIG.STORAGE_PROJECTNAME)

			const machineNameInput = document.getElementById(ELEMENTS.API_HOSTNAME) as HTMLInputElement
			if (machineNameInput) machineNameInput.value = ''

			const projectNameInput = document.getElementById(ELEMENTS.API_PROJECTNAME) as HTMLInputElement
			projectNameInput.value = ''

			return
		}

		console.log('[Hisar] Saving configuration...')
		Storage.saveMachine()
		Storage.saveProjectName()
	}
}
