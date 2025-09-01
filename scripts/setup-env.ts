import fs from 'node:fs';
import path from 'node:path';
import { runBunScript } from './run-script';

console.log('🌹 Setting up environment files for squadhead-template');

// Define file paths
const devVarsTemplatePath = path.join(process.cwd(), 'env/.dev.vars');
const envTemplatePath = path.join(process.cwd(), 'env/.env.production');

const wranglerTemplatePath = path.join(process.cwd(), 'env/wrangler.jsonc');

const webEnvProdPath = path.join(process.cwd(), 'packages/web/.env.production');
const webEnvPath = path.join(process.cwd(), 'packages/web/.env');
const webDevVarsPath = path.join(process.cwd(), 'packages/web/.dev.vars');
const webWranglerPath = path.join(process.cwd(), 'packages/web/wrangler.jsonc');
const webPackagePath = path.join(process.cwd(), 'packages/web/package.json');

const apiEnvPath = path.join(process.cwd(), 'packages/api/.dev.vars');
const apiWranglerPath = path.join(process.cwd(), 'packages/api/wrangler.jsonc');
const apiPackagePath = path.join(process.cwd(), 'packages/api/package.json');

const sharedEnvPath = path.join(process.cwd(), 'packages/shared/.env');
const rootPackagePath = path.join(process.cwd(), 'package.json');

try {
  // Function to copy example file to actual file if it doesn't exist
  const copyEnvFile = (targetPath: string, examplePath: string) => {
    if (fs.existsSync(examplePath)) {
      if (!fs.existsSync(targetPath)) {
        console.log(`Creating ${targetPath} from example file...`);
        fs.copyFileSync(examplePath, targetPath);
        console.log(`✅ Created ${targetPath}`);
        return true;
      }
      // If the target file already exists, we update it with the example file content
      console.log(`Updating ${targetPath} with example file content...`);
      fs.copyFileSync(examplePath, targetPath);
      console.log(`✅ Updated ${targetPath} with example file content`);
      return true;
    }

    if (fs.existsSync(targetPath)) {
      console.log(`${targetPath} already exists, skipping copy.`);
      return true;
    }

    console.error(`Example file ${examplePath} not found. Cannot create ${targetPath}.`);
    return false;
  };

  const copyWranglerFile = ({
    targetPath,
    templatePath,
    nameExt,
    main,
    additionalFields,
    excludeFields,
  }: {
    targetPath: string;
    templatePath: string;
    nameExt?: string;
    main: string;
    additionalFields?: Record<string, unknown>;
    excludeFields?: string[];
  }) => {
    if (fs.existsSync(templatePath)) {
      console.log(`Creating/updating ${targetPath} from template file...`);

      // Read the template file content
      const content = fs.readFileSync(templatePath, 'utf-8');

      try {
        // Since the template file is valid JSON, try parsing directly first
        let jsonContent: Record<string, unknown>;
        try {
          jsonContent = JSON.parse(content);
        } catch {
          // If direct parsing fails, try cleaning JSONC
          let cleanContent = content;

          // Remove BOM if present
          cleanContent = cleanContent.replace(/^\uFEFF/, '');

          // Remove single-line comments (// ...)
          cleanContent = cleanContent.replace(/^(\s*)\/\/.*$/gm, '');

          // Remove multi-line comments (/* ... */)
          cleanContent = cleanContent.replace(/\/\*[\s\S]*?\*\//g, '');

          // Remove trailing commas before closing brackets/braces
          cleanContent = cleanContent.replace(/,(\s*[}\]])/g, '$1');

          jsonContent = JSON.parse(cleanContent);
        }

        // Update nameExt and main fields
        jsonContent.name = nameExt ? `${jsonContent.name}-${nameExt}` : jsonContent.name;
        jsonContent.main = main;

        // Add any additional fields if provided
        if (additionalFields && Object.keys(additionalFields).length > 0) {
          console.log(`Adding additional fields to ${targetPath}:`, additionalFields);
          Object.assign(jsonContent, additionalFields);
        }

        // Exclude specified fields
        if (excludeFields && excludeFields.length > 0) {
          console.log(`Excluding fields from ${targetPath}:`, excludeFields);
          excludeFields.forEach((field) => {
            if (field in jsonContent) {
              delete jsonContent[field];
            }
          });
        }

        // Write the updated content to target file
        fs.writeFileSync(targetPath, JSON.stringify(jsonContent, null, 2));
        console.log(`✅ Created/updated ${targetPath} with nameExt: ${nameExt} and main: ${main}`);
        return true;
      } catch (parseError) {
        console.error(`Error parsing JSON from ${templatePath}:`, parseError);
        return false;
      }
    }

    if (fs.existsSync(targetPath)) {
      console.log(`${targetPath} already exists, skipping copy.`);
      return true;
    }

    console.error(`Template file ${templatePath} not found. Cannot create ${targetPath}.`);
    return false;
  };

  const updatePackageName = ({
    templatePath,
    packagePath,
    nameExt,
  }: {
    templatePath: string;
    packagePath: string;
    nameExt?: string;
  }) => {
    if (fs.existsSync(templatePath)) {
      try {
        const content = fs.readFileSync(templatePath, 'utf-8');

        // Parse the JSON content
        const jsonContent = JSON.parse(content);
        const originalName = jsonContent.name;

        const packageContent = fs.readFileSync(packagePath, 'utf-8');
        const packageJson = JSON.parse(packageContent);

        // Update the name in the package.json
        packageJson.name = nameExt ? `${originalName}-${nameExt}` : originalName;

        // Write the updated package.json back to file
        fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
        console.log(`✅ Updated package name in ${packagePath} to ${packageJson.name}`);
        return true;
      } catch (error) {
        console.error(`Error parsing JSON from ${templatePath}:`, error);
        return false;
      }
    }
  };

  const updateEnvType = (envTypesPath: string) => {
    try {
      if (!fs.existsSync(envTypesPath)) {
        console.log(`${envTypesPath} not found, skipping type updates.`);
        return false;
      }

      console.log('Updating CHAT_STATE and LOG_QUEUE types in env.d.ts...');
      let content = fs.readFileSync(envTypesPath, 'utf-8');
      let hasUpdates = false;

      // Replace the generic DurableObjectNamespace with the typed version for CHAT_STATE
      const chatStatePattern = /CHAT_STATE:\s*DurableObjectNamespace(?!<)/g;
      const chatStateReplacement = 'CHAT_STATE: DurableObjectNamespace<import("helloshop-server/src/api/durable.objects/chat.state").ChatState>';

      if (chatStatePattern.test(content)) {
        content = content.replace(chatStatePattern, chatStateReplacement);
        console.log('✅ Updated CHAT_STATE type to include ChatState import');
        hasUpdates = true;
      }

      // Replace the generic Queue with the typed version for LOG_QUEUE
      const logQueuePattern = /LOG_QUEUE:\s*Queue(?!<)/g;
      const logQueueReplacement = 'LOG_QUEUE: Queue<import("helloshop-server/src/core/cf-queue").HelloShopLog>';

      if (logQueuePattern.test(content)) {
        content = content.replace(logQueuePattern, logQueueReplacement);
        console.log('✅ Updated LOG_QUEUE type to include HelloShopLog import');
        hasUpdates = true;
      }

      if (hasUpdates) {
        fs.writeFileSync(envTypesPath, content);
        console.log('✅ All type updates completed successfully');
      } else {
        console.log('All types already appear to be correctly typed or not found');
      }

      return true;
    } catch (error) {
      console.error('Error updating types:', error);
      return false;
    }
  };

  const webEnvCopied = copyEnvFile(webEnvPath, devVarsTemplatePath);
  const webDevVarsCopied = copyEnvFile(webDevVarsPath, devVarsTemplatePath);
  const webEnvProdCopied = copyEnvFile(webEnvProdPath, envTemplatePath);
  const webWranglerCopied = copyWranglerFile({
    targetPath: webWranglerPath,
    templatePath: wranglerTemplatePath,
    nameExt: 'web',
    main: '.open-next/worker.js',
    additionalFields: {
      assets: {
        directory: '.open-next/assets',
        binding: 'ASSETS',
      },
    },
    excludeFields: ['queues', 'durable_objects', 'migrations']
  });
  const apiEnvCopied = copyEnvFile(apiEnvPath, devVarsTemplatePath);
  const apiWranglerCopied = copyWranglerFile({
    targetPath: apiWranglerPath,
    templatePath: wranglerTemplatePath,
    nameExt: 'server',
    main: 'src/index.ts',
  });

  const sharedEnvCopied = copyEnvFile(sharedEnvPath, devVarsTemplatePath);
  const webPackageUpdated = updatePackageName({
    templatePath: wranglerTemplatePath,
    packagePath: webPackagePath,
    nameExt: 'web',
  });
  const apiPackageUpdated = updatePackageName({
    templatePath: wranglerTemplatePath,
    packagePath: apiPackagePath,
    nameExt: 'server',
  });

  const rootPackageUpdated = updatePackageName({
    templatePath: wranglerTemplatePath,
    packagePath: rootPackagePath,
  });
  const generatedEnvTypes = await runBunScript('cf-typegen');
  
  // Update CHAT_STATE type after generating env types
  const envTypesPath = path.join(process.cwd(), 'env/env.d.ts');
  const updatedChatStateType = updateEnvType(envTypesPath);
  
  if (
    webEnvCopied &&
    webDevVarsCopied &&
    webEnvProdCopied &&
    webWranglerCopied &&
    apiEnvCopied &&
    apiWranglerCopied &&
    sharedEnvCopied &&
    generatedEnvTypes &&
    updatedChatStateType &&
    webPackageUpdated &&
    apiPackageUpdated &&
    rootPackageUpdated
  ) {
    console.log('✅ Environment setup complete!');
  } else {
    console.log('⚠️ Environment setup completed with warnings.');
  }

  process.exit(0);
} catch (error) {
  console.error(
    '❌ Error setting up environment:',
    error instanceof Error ? error.message : String(error)
  );
  process.exit(1);
}
