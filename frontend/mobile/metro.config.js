// Metro configuration for the NARSync mobile workspace.
// Expo is installed in an npm workspace, so dependencies are split between
// frontend/mobile/node_modules (react/react-dom) and the root node_modules.
// Watching the workspace root keeps Fast Refresh working across hoisted
// packages, and pinning nodeModulesPaths makes Metro resolve the mobile copy of
// react (19.3.0, matching Expo SDK 58) instead of the web dashboard's 19.3.1.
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
config.resolver.disableHierarchicalLookup = true

module.exports = config
