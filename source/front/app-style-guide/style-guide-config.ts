/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Style guide configuration                                                    ║
║ Local configuration for suite editor specimens without a prepared session.  ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

import { Config } from '@core/cfg/config.ts'
import type { StringDictionary } from '@core/std'

const Values: StringDictionary = {
  LOCAL_DB_NAME: 'style-guide',
  DOCUMENT_INBOX_DB_NAME: 'style-guide-attachments',
  ATTACHMENTS_SERVER_ROOT: 'style-guide-attachments',
  FIELD_BINDER_INBOX_DB_NAME: 'style-guide-binder-inbox',
  FIELD_BINDER_DB_NAME: 'style-guide-binder',
  FIELD_BINDER_SERVER_ROOT: 'style-guide-binder'
}

Config.init({
  get: name => Values[name],
  fail: message => {
    throw new Error(message)
  }
}, Object.keys(Values))
