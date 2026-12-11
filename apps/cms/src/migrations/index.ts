import * as migration_20261211_134909_initial from './20261211_134909_initial';
import * as migration_20261211_140046_blob_object_key from './20261211_140046_blob_object_key';
import * as migration_20261211_141730_site_section_names from './20261211_141730_site_section_names';

export const migrations = [
  {
    up: migration_20261211_134909_initial.up,
    down: migration_20261211_134909_initial.down,
    name: '20261211_134909_initial',
  },
  {
    up: migration_20261211_140046_blob_object_key.up,
    down: migration_20261211_140046_blob_object_key.down,
    name: '20261211_140046_blob_object_key',
  },
  {
    up: migration_20261211_141730_site_section_names.up,
    down: migration_20261211_141730_site_section_names.down,
    name: '20261211_141730_site_section_names'
  },
];
