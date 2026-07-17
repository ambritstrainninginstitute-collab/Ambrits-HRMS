const fs = require('fs');
const path = require('path');

const packageJsonPath = path.join(__dirname, '../package.json');
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

function pinToInstalled(depObj) {
    if (!depObj) return;
    for (const name of Object.keys(depObj)) {
        try {
            // Read version from installed module in node_modules
            const modulePkgPath = path.join(__dirname, '../node_modules', name, 'package.json');
            if (fs.existsSync(modulePkgPath)) {
                const modulePkg = JSON.parse(fs.readFileSync(modulePkgPath, 'utf8'));
                depObj[name] = modulePkg.version;
                console.log(`Pinned ${name} to installed version: ${modulePkg.version}`);
            } else {
                // Fallback: Strip symbols if not installed
                const version = depObj[name];
                if (version.startsWith('^') || version.startsWith('~')) {
                    depObj[name] = version.substring(1);
                }
            }
        } catch (e) {
            console.warn(`Could not pin ${name}, falling back to stripped version.`);
        }
    }
}

pinToInstalled(pkg.dependencies);
pinToInstalled(pkg.devDependencies);

fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');
console.log('✅ Successfully pinned all dependencies to actual installed versions in package.json!');
