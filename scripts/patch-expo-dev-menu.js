const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, '../node_modules/expo-dev-menu/ios/DevMenuViewController.swift');

try {
  if (fs.existsSync(targetFile)) {
    console.log('[Patch] Found DevMenuViewController.swift. Patching...');
    let content = fs.readFileSync(targetFile, 'utf8');
    
    // Replace let isSimulator = TARGET_IPHONE_SIMULATOR > 0
    const targetStr = 'let isSimulator = TARGET_IPHONE_SIMULATOR > 0';
    const replacementStr = `#if targetEnvironment(simulator)\nlet isSimulator = true\n#else\nlet isSimulator = false\n#endif`;
    
    if (content.includes(targetStr)) {
      content = content.replace(targetStr, replacementStr);
      fs.writeFileSync(targetFile, content, 'utf8');
      console.log('[Patch] Successfully patched DevMenuViewController.swift for Xcode 16 compatibility.');
    } else if (content.includes('let isSimulator = true')) {
      console.log('[Patch] DevMenuViewController.swift is already patched.');
    } else {
      console.warn('[Patch] Target string not found in DevMenuViewController.swift');
    }
  } else {
    console.warn('[Patch] DevMenuViewController.swift not found at:', targetFile);
  }
} catch (error) {
  console.error('[Patch] Failed to patch DevMenuViewController.swift:', error);
}
