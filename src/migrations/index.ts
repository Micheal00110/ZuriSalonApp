import * as migration_20261208_072257_initial_neon_schema from './20261208_072257_initial_neon_schema';
import * as migration_20261209_202103_add_signup_profile_preferences from './20261209_202103_add_signup_profile_preferences';

export const migrations = [
  {
    up: migration_20261208_072257_initial_neon_schema.up,
    down: migration_20261208_072257_initial_neon_schema.down,
    name: '20261208_072257_initial_neon_schema',
  },
  {
    up: migration_20261209_202103_add_signup_profile_preferences.up,
    down: migration_20261209_202103_add_signup_profile_preferences.down,
    name: '20261209_202103_add_signup_profile_preferences'
  },
];
