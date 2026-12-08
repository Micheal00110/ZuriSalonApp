import * as migration_20261208_072257_initial_neon_schema from './20261208_072257_initial_neon_schema';

export const migrations = [
  {
    up: migration_20261208_072257_initial_neon_schema.up,
    down: migration_20261208_072257_initial_neon_schema.down,
    name: '20261208_072257_initial_neon_schema'
  },
];
