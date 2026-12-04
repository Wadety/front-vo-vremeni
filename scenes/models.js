import { DRACOLoader } from './parade/vendor/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from './parade/vendor/examples/jsm/loaders/GLTFLoader.js';

export async function loadModels(directory, names, options = {}) {
  const decoder = new DRACOLoader();
  decoder.setDecoderPath(new URL('./parade/vendor/examples/jsm/libs/draco/',import.meta.url).href);
  decoder.setWorkerLimit(2);
  const loader = new GLTFLoader().setDRACOLoader(decoder);
  try {
    return await Promise.all(names.map(async name => {
      const {scene} = await loader.loadAsync(new URL(name+'.glb',directory).href);
      scene.traverse(object => {
        if(!object.isMesh)return;
        const material = object.material;
        object.castShadow = options.castShadow !== false && !material.transparent;
        object.receiveShadow = !material.transparent;
      });
      return scene;
    }));
  } finally {
    decoder.dispose();
  }
}
