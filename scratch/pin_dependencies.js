const fs = require('fs');
const path = require('path');

const packageJsonPath = path.join(__dirname, '../package.json');
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

function pinVersions(depObj) {
    if (!depObj) return;
    for (const [name, version] of Object.entries(depObj)) {
        // Strip out ^ or ~ from the start of the version string
        if (version.startsWith('^') || version.startsWith('~')) {
            depObj[name] = version.substring(1);
        }
    }
}

pinVersions(pkg.dependencies);
pinVersions(pkg.devDependencies);

fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');
console.log('✅ Successfully pinned all dependencies in package.json!');
