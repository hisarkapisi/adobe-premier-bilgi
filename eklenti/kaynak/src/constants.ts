export const PLUGIN = {
	VERSION: require('../package.json').version.toString(),
	UPDATE_URL: '',
}

export enum CONFIG {
	SUNUCU_ADRESI = 'https://adobepremierbilgi.hisarlab.com/api/v1/users/current/heartbeats', // ?api_key=... will be append at the end
	STORAGE_PLUGIN_ENABLED = 'hisar_dosya_bilgi_enabled',
	STORAGE_API_KEY = 'hisar_dosya_bilgi_key',
	STORAGE_MACHINE = 'hisar_dosya_bilgi_machine',
	STORAGE_PROJECTNAME = 'hisar_dosya_bilgi_project_name',
	HEARTBEAT_INTERVAL = 120000, //* 2min interval
}

export enum ELEMENTS {
	API_KEY_INPUT = 'waka_key',
	API_HOSTNAME = 'waka_api_hostname',
	API_PROJECTNAME = 'waka_api_projectname',
	API_KEY_SAVE_BTN = 'waka_submitkey',
	CONFIG_RESET_BTN = 'waka_reset_config',
	CONFIG_SAVE_BTN = 'waka_save_config',
	INPUT_ERROR_MESSAGE = 'waka_error_msg',
	API_CONNECTION_STATUS = 'connectionStatus',
	EXTENSION_ENABLED_CHECKBOX = 'waka_enabled',
	EXTENSION_UPDATE_AVAILABLE = 'waka_update_available',
}

export enum STATUS {
	BAD_REQUEST,
	SERVER_ERROR,
	INVALID_API_KEY,
	NO_API_KEY_PROVIDED,
	UNAUTHORIZED,
	DISCONNECTED,
	CONNECTED,
}
