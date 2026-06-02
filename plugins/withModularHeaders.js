const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withModularHeaders(config) {
  return withDangerousMod(config, [
    'ios',
    async (config) => {
      const podfilePath = path.join(config.modRequest.platformProjectRoot, 'Podfile');
      let podfileContent = await fs.promises.readFile(podfilePath, 'utf8');

      // Add our Xcode 16 gRPC and BoringSSL patch to post_install
      if (!podfileContent.includes('Traits::CallSeqFactory')) {
        const postInstallRegex = /post_install do \|installer\|/;
        if (postInstallRegex.test(podfileContent)) {
          const patchCode = `post_install do |installer|
    # Fix for BoringSSL/gRPC unsupported -G flag and template errors on Xcode 16
    installer.pods_project.targets.each do |target|
      # Strip the problematic -GCC_WARN_INHIBIT_ALL_WARNINGS flag which Clang incorrectly translates to -G
      if target.name == 'BoringSSL-GRPC'
        target.source_build_phase.files.each do |file|
          if file.settings && file.settings['COMPILER_FLAGS']
            flags = file.settings['COMPILER_FLAGS'].split
            flags.reject! { |flag| flag == '-GCC_WARN_INHIBIT_ALL_WARNINGS' }
            file.settings['COMPILER_FLAGS'] = flags.join(' ')
          end
        end
      end

      target.build_configurations.each do |config|
        if ['BoringSSL-GRPC', 'gRPC-Core', 'gRPC-C++'].include? target.name
          config.build_settings['OTHER_CFLAGS'] ||= ['$(inherited)']
          config.build_settings['OTHER_CFLAGS'] << '-Wno-unused-command-line-argument'
        end
      end
    end
    
    # Patch gRPC-Core and gRPC-C++ basic_seq.h to fix Xcode 16 compilation error
    ['gRPC-Core', 'gRPC-C++'].each do |pod_name|
      grpc_path = "Pods/#{pod_name}/src/core/lib/promise/detail/basic_seq.h"
      if File.exist?(grpc_path)
        content = File.read(grpc_path)
        if content.include?("Traits::template CallSeqFactory(f_,")
          new_content = content.gsub("Traits::template CallSeqFactory(f_,", "Traits::CallSeqFactory(f_,")
          File.write(grpc_path, new_content)
        end
      end
    end`;
          podfileContent = podfileContent.replace(postInstallRegex, patchCode);
          console.log('[withModularHeaders] Successfully added Xcode 16 gRPC patch to Podfile post_install');
        }
      }

      await fs.promises.writeFile(podfilePath, podfileContent, 'utf8');
      return config;
    },
  ]);
}

module.exports = withModularHeaders;
