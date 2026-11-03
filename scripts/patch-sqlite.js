const fs = require('fs');
const path = require('path');

// Patch 1: react-native-sqlite-storage jcenter -> mavenCentral
const sqliteGradle = path.join(
  __dirname,
  '../node_modules/react-native-sqlite-storage/platforms/android/build.gradle',
);
if (fs.existsSync(sqliteGradle)) {
  const original = fs.readFileSync(sqliteGradle, 'utf8');
  const patched = original.replace(/jcenter\(\)/g, 'mavenCentral()');
  if (original !== patched) {
    fs.writeFileSync(sqliteGradle, patched, 'utf8');
    console.log('Patched react-native-sqlite-storage: replaced jcenter() with mavenCentral()');
  }
}

// Patch 2: @react-native-documents/picker nullable ReadableMap Kotlin compile error
const pickerKt = path.join(
  __dirname,
  '../node_modules/@react-native-documents/picker/android/src/main/java/com/reactnativedocumentpicker/FileOperations.kt',
);
if (fs.existsSync(pickerKt)) {
  const original = fs.readFileSync(pickerKt, 'utf8');
  const patched = original.replace(
    'val map = filesToCopy.getMap(i)',
    'val map = filesToCopy.getMap(i)!!',
  );
  if (original !== patched) {
    fs.writeFileSync(pickerKt, patched, 'utf8');
    console.log('Patched @react-native-documents/picker: fixed nullable ReadableMap');
  }
}
