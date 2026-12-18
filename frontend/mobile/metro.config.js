// Metro configuration for the NARSync mobile workspace.
// Expo is installed in an npm workspace, so some dependencies live in the
// root node_modules. Watching the workspace root keeps Fast Refresh working
// across hoisted packages, and nodeModulesPaths lists the mobile copy of
// dependencies first. react/react-dom are pinned to 19.3.0 in both workspaces
// so npm hoists a single copy at the workspace root (no duplicate React
// installs).
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const workspaceRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

config.watchFolders = [projectRoot, workspaceRoot]
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
]
config.resolver.disableHierarchicalLookup = false

module.exports = config
