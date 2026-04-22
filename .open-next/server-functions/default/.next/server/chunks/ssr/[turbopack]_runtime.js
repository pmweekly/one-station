const RUNTIME_PUBLIC_PATH = "server/chunks/ssr/[turbopack]_runtime.js";
const RELATIVE_ROOT_PATH = "..";
const ASSET_PREFIX = "/_next/";
const WORKER_FORWARDED_GLOBALS = ["NEXT_DEPLOYMENT_ID","NEXT_CLIENT_ASSET_SUFFIX"];
// Apply forwarded globals from workerData if running in a worker thread
if (typeof require !== 'undefined') {
    try {
        const { workerData } = require('worker_threads');
        if (workerData?.__turbopack_globals__) {
            Object.assign(globalThis, workerData.__turbopack_globals__);
            // Remove internal data so it's not visible to user code
            delete workerData.__turbopack_globals__;
        }
    } catch (_) {
        // Not in a worker thread context, ignore
    }
}
/**
 * This file contains runtime types and functions that are shared between all
 * TurboPack ECMAScript runtimes.
 *
 * It will be prepended to the runtime code of each runtime.
 */ /* eslint-disable @typescript-eslint/no-unused-vars */ /// <reference path="./runtime-types.d.ts" />
/**
 * Describes why a module was instantiated.
 * Shared between browser and Node.js runtimes.
 */ var SourceType = /*#__PURE__*/ function(SourceType) {
    /**
   * The module was instantiated because it was included in an evaluated chunk's
   * runtime.
   * SourceData is a ChunkPath.
   */ SourceType[SourceType["Runtime"] = 0] = "Runtime";
    /**
   * The module was instantiated because a parent module imported it.
   * SourceData is a ModuleId.
   */ SourceType[SourceType["Parent"] = 1] = "Parent";
    /**
   * The module was instantiated because it was included in a chunk's hot module
   * update.
   * SourceData is an array of ModuleIds or undefined.
   */ SourceType[SourceType["Update"] = 2] = "Update";
    return SourceType;
}(SourceType || {});
/**
 * Flag indicating which module object type to create when a module is merged. Set to `true`
 * by each runtime that uses ModuleWithDirection (browser dev-base.ts, nodejs dev-base.ts,
 * nodejs build-base.ts). Browser production (build-base.ts) leaves it as `false` since it
 * uses plain Module objects.
 */ let createModuleWithDirectionFlag = false;
const REEXPORTED_OBJECTS = new WeakMap();
/**
 * Constructs the `__turbopack_context__` object for a module.
 */ function Context(module, exports) {
    this.m = module;
    // We need to store this here instead of accessing it from the module object to:
    // 1. Make it available to factories directly, since we rewrite `this` to
    //    `__turbopack_context__.e` in CJS modules.
    // 2. Support async modules which rewrite `module.exports` to a promise, so we
    //    can still access the original exports object from functions like
    //    `esmExport`
    // Ideally we could find a new approach for async modules and drop this property altogether.
    this.e = exports;
}
const contextPrototype = Context.prototype;
const hasOwnProperty = Object.prototype.hasOwnProperty;
const toStringTag = typeof Symbol !== 'undefined' && Symbol.toStringTag;
function defineProp(obj, name, options) {
    if (!hasOwnProperty.call(obj, name)) Object.defineProperty(obj, name, options);
}
function getOverwrittenModule(moduleCache, id) {
    let module = moduleCache[id];
    if (!module) {
        if (createModuleWithDirectionFlag) {
            // set in development modes for hmr support
            module = createModuleWithDirection(id);
        } else {
            module = createModuleObject(id);
        }
        moduleCache[id] = module;
    }
    return module;
}
/**
 * Creates the module object. Only done here to ensure all module objects have the same shape.
 */ function createModuleObject(id) {
    return {
        exports: {},
        error: undefined,
        id,
        namespaceObject: undefined
    };
}
function createModuleWithDirection(id) {
    return {
        exports: {},
        error: undefined,
        id,
        namespaceObject: undefined,
        parents: [],
        children: []
    };
}
const BindingTag_Value = 0;
/**
 * Adds the getters to the exports object.
 */ function esm(exports, bindings) {
    defineProp(exports, '__esModule', {
        value: true
    });
    if (toStringTag) defineProp(exports, toStringTag, {
        value: 'Module'
    });
    let i = 0;
    while(i < bindings.length){
        const propName = bindings[i++];
        const tagOrFunction = bindings[i++];
        if (typeof tagOrFunction === 'number') {
            if (tagOrFunction === BindingTag_Value) {
                defineProp(exports, propName, {
                    value: bindings[i++],
                    enumerable: true,
                    writable: false
                });
            } else {
                throw new Error(`unexpected tag: ${tagOrFunction}`);
            }
        } else {
            const getterFn = tagOrFunction;
            if (typeof bindings[i] === 'function') {
                const setterFn = bindings[i++];
                defineProp(exports, propName, {
                    get: getterFn,
                    set: setterFn,
                    enumerable: true
                });
            } else {
                defineProp(exports, propName, {
                    get: getterFn,
                    enumerable: true
                });
            }
        }
    }
    Object.seal(exports);
}
/**
 * Makes the module an ESM with exports
 */ function esmExport(bindings, id) {
    let module;
    let exports;
    if (id != null) {
        module = getOverwrittenModule(this.c, id);
        exports = module.exports;
    } else {
        module = this.m;
        exports = this.e;
    }
    module.namespaceObject = exports;
    esm(exports, bindings);
}
contextPrototype.s = esmExport;
function ensureDynamicExports(module, exports) {
    let reexportedObjects = REEXPORTED_OBJECTS.get(module);
    if (!reexportedObjects) {
        REEXPORTED_OBJECTS.set(module, reexportedObjects = []);
        module.exports = module.namespaceObject = new Proxy(exports, {
            get (target, prop) {
                if (hasOwnProperty.call(target, prop) || prop === 'default' || prop === '__esModule') {
                    return Reflect.get(target, prop);
                }
                for (const obj of reexportedObjects){
                    const value = Reflect.get(obj, prop);
                    if (value !== undefined) return value;
                }
                return undefined;
            },
            ownKeys (target) {
                const keys = Reflect.ownKeys(target);
                for (const obj of reexportedObjects){
                    for (const key of Reflect.ownKeys(obj)){
                        if (key !== 'default' && !keys.includes(key)) keys.push(key);
                    }
                }
                return keys;
            }
        });
    }
    return reexportedObjects;
}
/**
 * Dynamically exports properties from an object
 */ function dynamicExport(object, id) {
    let module;
    let exports;
    if (id != null) {
        module = getOverwrittenModule(this.c, id);
        exports = module.exports;
    } else {
        module = this.m;
        exports = this.e;
    }
    const reexportedObjects = ensureDynamicExports(module, exports);
    if (typeof object === 'object' && object !== null) {
        reexportedObjects.push(object);
    }
}
contextPrototype.j = dynamicExport;
function exportValue(value, id) {
    let module;
    if (id != null) {
        module = getOverwrittenModule(this.c, id);
    } else {
        module = this.m;
    }
    module.exports = value;
}
contextPrototype.v = exportValue;
function exportNamespace(namespace, id) {
    let module;
    if (id != null) {
        module = getOverwrittenModule(this.c, id);
    } else {
        module = this.m;
    }
    module.exports = module.namespaceObject = namespace;
}
contextPrototype.n = exportNamespace;
function createGetter(obj, key) {
    return ()=>obj[key];
}
/**
 * @returns prototype of the object
 */ const getProto = Object.getPrototypeOf ? (obj)=>Object.getPrototypeOf(obj) : (obj)=>obj.__proto__;
/** Prototypes that are not expanded for exports */ const LEAF_PROTOTYPES = [
    null,
    getProto({}),
    getProto([]),
    getProto(getProto)
];
/**
 * @param raw
 * @param ns
 * @param allowExportDefault
 *   * `false`: will have the raw module as default export
 *   * `true`: will have the default property as default export
 */ function interopEsm(raw, ns, allowExportDefault) {
    const bindings = [];
    let defaultLocation = -1;
    for(let current = raw; (typeof current === 'object' || typeof current === 'function') && !LEAF_PROTOTYPES.includes(current); current = getProto(current)){
        for (const key of Object.getOwnPropertyNames(current)){
            bindings.push(key, createGetter(raw, key));
            if (defaultLocation === -1 && key === 'default') {
                defaultLocation = bindings.length - 1;
            }
        }
    }
    // this is not really correct
    // we should set the `default` getter if the imported module is a `.cjs file`
    if (!(allowExportDefault && defaultLocation >= 0)) {
        // Replace the binding with one for the namespace itself in order to preserve iteration order.
        if (defaultLocation >= 0) {
            // Replace the getter with the value
            bindings.splice(defaultLocation, 1, BindingTag_Value, raw);
        } else {
            bindings.push('default', BindingTag_Value, raw);
        }
    }
    esm(ns, bindings);
    return ns;
}
function createNS(raw) {
    if (typeof raw === 'function') {
        return function(...args) {
            return raw.apply(this, args);
        };
    } else {
        return Object.create(null);
    }
}
function esmImport(id) {
    const module = getOrInstantiateModuleFromParent(id, this.m);
    // any ES module has to have `module.namespaceObject` defined.
    if (module.namespaceObject) return module.namespaceObject;
    // only ESM can be an async module, so we don't need to worry about exports being a promise here.
    const raw = module.exports;
    return module.namespaceObject = interopEsm(raw, createNS(raw), raw && raw.__esModule);
}
contextPrototype.i = esmImport;
function asyncLoader(moduleId) {
    const loader = this.r(moduleId);
    return loader(esmImport.bind(this));
}
contextPrototype.A = asyncLoader;
// Add a simple runtime require so that environments without one can still pass
// `typeof require` CommonJS checks so that exports are correctly registered.
const runtimeRequire = // @ts-ignore
typeof require === 'function' ? require : function require1() {
    throw new Error('Unexpected use of runtime require');
};
contextPrototype.t = runtimeRequire;
function commonJsRequire(id) {
    return getOrInstantiateModuleFromParent(id, this.m).exports;
}
contextPrototype.r = commonJsRequire;
/**
 * Remove fragments and query parameters since they are never part of the context map keys
 *
 * This matches how we parse patterns at resolving time.  Arguably we should only do this for
 * strings passed to `import` but the resolve does it for `import` and `require` and so we do
 * here as well.
 */ function parseRequest(request) {
    // Per the URI spec fragments can contain `?` characters, so we should trim it off first
    // https://datatracker.ietf.org/doc/html/rfc3986#section-3.5
    const hashIndex = request.indexOf('#');
    if (hashIndex !== -1) {
        request = request.substring(0, hashIndex);
    }
    const queryIndex = request.indexOf('?');
    if (queryIndex !== -1) {
        request = request.substring(0, queryIndex);
    }
    return request;
}
/**
 * `require.context` and require/import expression runtime.
 */ function moduleContext(map) {
    function moduleContext(id) {
        id = parseRequest(id);
        if (hasOwnProperty.call(map, id)) {
            return map[id].module();
        }
        const e = new Error(`Cannot find module '${id}'`);
        e.code = 'MODULE_NOT_FOUND';
        throw e;
    }
    moduleContext.keys = ()=>{
        return Object.keys(map);
    };
    moduleContext.resolve = (id)=>{
        id = parseRequest(id);
        if (hasOwnProperty.call(map, id)) {
            return map[id].id();
        }
        const e = new Error(`Cannot find module '${id}'`);
        e.code = 'MODULE_NOT_FOUND';
        throw e;
    };
    moduleContext.import = async (id)=>{
        return await moduleContext(id);
    };
    return moduleContext;
}
contextPrototype.f = moduleContext;
/**
 * Returns the path of a chunk defined by its data.
 */ function getChunkPath(chunkData) {
    return typeof chunkData === 'string' ? chunkData : chunkData.path;
}
function isPromise(maybePromise) {
    return maybePromise != null && typeof maybePromise === 'object' && 'then' in maybePromise && typeof maybePromise.then === 'function';
}
function isAsyncModuleExt(obj) {
    return turbopackQueues in obj;
}
function createPromise() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej)=>{
        reject = rej;
        resolve = res;
    });
    return {
        promise,
        resolve: resolve,
        reject: reject
    };
}
// Load the CompressedmoduleFactories of a chunk into the `moduleFactories` Map.
// The CompressedModuleFactories format is
// - 1 or more module ids
// - a module factory function
// So walking this is a little complex but the flat structure is also fast to
// traverse, we can use `typeof` operators to distinguish the two cases.
function installCompressedModuleFactories(chunkModules, offset, moduleFactories, newModuleId) {
    let i = offset;
    while(i < chunkModules.length){
        let end = i + 1;
        // Find our factory function
        while(end < chunkModules.length && typeof chunkModules[end] !== 'function'){
            end++;
        }
        if (end === chunkModules.length) {
            throw new Error('malformed chunk format, expected a factory function');
        }
        // Install the factory for each module ID that doesn't already have one.
        // When some IDs in this group already have a factory, reuse that existing
        // group factory for the missing IDs to keep all IDs in the group consistent.
        // Otherwise, install the factory from this chunk.
        const moduleFactoryFn = chunkModules[end];
        let existingGroupFactory = undefined;
        for(let j = i; j < end; j++){
            const id = chunkModules[j];
            const existingFactory = moduleFactories.get(id);
            if (existingFactory) {
                existingGroupFactory = existingFactory;
                break;
            }
        }
        const factoryToInstall = existingGroupFactory ?? moduleFactoryFn;
        let didInstallFactory = false;
        for(let j = i; j < end; j++){
            const id = chunkModules[j];
            if (!moduleFactories.has(id)) {
                if (!didInstallFactory) {
                    if (factoryToInstall === moduleFactoryFn) {
                        applyModuleFactoryName(moduleFactoryFn);
                    }
                    didInstallFactory = true;
                }
                moduleFactories.set(id, factoryToInstall);
                newModuleId?.(id);
            }
        }
        i = end + 1; // end is pointing at the last factory advance to the next id or the end of the array.
    }
}
// everything below is adapted from webpack
// https://github.com/webpack/webpack/blob/6be4065ade1e252c1d8dcba4af0f43e32af1bdc1/lib/runtime/AsyncModuleRuntimeModule.js#L13
const turbopackQueues = Symbol('turbopack queues');
const turbopackExports = Symbol('turbopack exports');
const turbopackError = Symbol('turbopack error');
function resolveQueue(queue) {
    if (queue && queue.status !== 1) {
        queue.status = 1;
        queue.forEach((fn)=>fn.queueCount--);
        queue.forEach((fn)=>fn.queueCount-- ? fn.queueCount++ : fn());
    }
}
function wrapDeps(deps) {
    return deps.map((dep)=>{
        if (dep !== null && typeof dep === 'object') {
            if (isAsyncModuleExt(dep)) return dep;
            if (isPromise(dep)) {
                const queue = Object.assign([], {
                    status: 0
                });
                const obj = {
                    [turbopackExports]: {},
                    [turbopackQueues]: (fn)=>fn(queue)
                };
                dep.then((res)=>{
                    obj[turbopackExports] = res;
                    resolveQueue(queue);
                }, (err)=>{
                    obj[turbopackError] = err;
                    resolveQueue(queue);
                });
                return obj;
            }
        }
        return {
            [turbopackExports]: dep,
            [turbopackQueues]: ()=>{}
        };
    });
}
function asyncModule(body, hasAwait) {
    const module = this.m;
    const queue = hasAwait ? Object.assign([], {
        status: -1
    }) : undefined;
    const depQueues = new Set();
    const { resolve, reject, promise: rawPromise } = createPromise();
    const promise = Object.assign(rawPromise, {
        [turbopackExports]: module.exports,
        [turbopackQueues]: (fn)=>{
            queue && fn(queue);
            depQueues.forEach(fn);
            promise['catch'](()=>{});
        }
    });
    const attributes = {
        get () {
            return promise;
        },
        set (v) {
            // Calling `esmExport` leads to this.
            if (v !== promise) {
                promise[turbopackExports] = v;
            }
        }
    };
    Object.defineProperty(module, 'exports', attributes);
    Object.defineProperty(module, 'namespaceObject', attributes);
    function handleAsyncDependencies(deps) {
        const currentDeps = wrapDeps(deps);
        const getResult = ()=>currentDeps.map((d)=>{
                if (d[turbopackError]) throw d[turbopackError];
                return d[turbopackExports];
            });
        const { promise, resolve } = createPromise();
        const fn = Object.assign(()=>resolve(getResult), {
            queueCount: 0
        });
        function fnQueue(q) {
            if (q !== queue && !depQueues.has(q)) {
                depQueues.add(q);
                if (q && q.status === 0) {
                    fn.queueCount++;
                    q.push(fn);
                }
            }
        }
        currentDeps.map((dep)=>dep[turbopackQueues](fnQueue));
        return fn.queueCount ? promise : getResult();
    }
    function asyncResult(err) {
        if (err) {
            reject(promise[turbopackError] = err);
        } else {
            resolve(promise[turbopackExports]);
        }
        resolveQueue(queue);
    }
    body(handleAsyncDependencies, asyncResult);
    if (queue && queue.status === -1) {
        queue.status = 0;
    }
}
contextPrototype.a = asyncModule;
/**
 * A pseudo "fake" URL object to resolve to its relative path.
 *
 * When UrlRewriteBehavior is set to relative, calls to the `new URL()` will construct url without base using this
 * runtime function to generate context-agnostic urls between different rendering context, i.e ssr / client to avoid
 * hydration mismatch.
 *
 * This is based on webpack's existing implementation:
 * https://github.com/webpack/webpack/blob/87660921808566ef3b8796f8df61bd79fc026108/lib/runtime/RelativeUrlRuntimeModule.js
 */ const relativeURL = function relativeURL(inputUrl) {
    const realUrl = new URL(inputUrl, 'x:/');
    const values = {};
    for(const key in realUrl)values[key] = realUrl[key];
    values.href = inputUrl;
    values.pathname = inputUrl.replace(/[?#].*/, '');
    values.origin = values.protocol = '';
    values.toString = values.toJSON = (..._args)=>inputUrl;
    for(const key in values)Object.defineProperty(this, key, {
        enumerable: true,
        configurable: true,
        value: values[key]
    });
};
relativeURL.prototype = URL.prototype;
contextPrototype.U = relativeURL;
/**
 * Utility function to ensure all variants of an enum are handled.
 */ function invariant(never, computeMessage) {
    throw new Error(`Invariant: ${computeMessage(never)}`);
}
/**
 * Constructs an error message for when a module factory is not available.
 */ function factoryNotAvailableMessage(moduleId, sourceType, sourceData) {
    let instantiationReason;
    switch(sourceType){
        case 0:
            instantiationReason = `as a runtime entry of chunk ${sourceData}`;
            break;
        case 1:
            instantiationReason = `because it was required from module ${sourceData}`;
            break;
        case 2:
            instantiationReason = 'because of an HMR update';
            break;
        default:
            invariant(sourceType, (sourceType)=>`Unknown source type: ${sourceType}`);
    }
    return `Module ${moduleId} was instantiated ${instantiationReason}, but the module factory is not available.`;
}
/**
 * A stub function to make `require` available but non-functional in ESM.
 */ function requireStub(_moduleId) {
    throw new Error('dynamic usage of require is not supported');
}
contextPrototype.z = requireStub;
// Make `globalThis` available to the module in a way that cannot be shadowed by a local variable.
contextPrototype.g = globalThis;
function applyModuleFactoryName(factory) {
    // Give the module factory a nice name to improve stack traces.
    Object.defineProperty(factory, 'name', {
        value: 'module evaluation'
    });
}
/// <reference path="../shared/runtime/runtime-utils.ts" />
/// A 'base' utilities to support runtime can have externals.
/// Currently this is for node.js / edge runtime both.
/// If a fn requires node.js specific behavior, it should be placed in `node-external-utils` instead.
async function externalImport(id) {
    let raw;
    try {
        switch (id) {
  case "next/dist/compiled/@vercel/og/index.node.js":
    raw = await import("next/dist/compiled/@vercel/og/index.edge.js");
    break;
  default:
    raw = await import(id);
};
    } catch (err) {
        // TODO(alexkirsz) This can happen when a client-side module tries to load
        // an external module we don't provide a shim for (e.g. querystring, url).
        // For now, we fail semi-silently, but in the future this should be a
        // compilation error.
        throw new Error(`Failed to load external module ${id}: ${err}`);
    }
    if (raw && raw.__esModule && raw.default && 'default' in raw.default) {
        return interopEsm(raw.default, createNS(raw), true);
    }
    return raw;
}
contextPrototype.y = externalImport;
function externalRequire(id, thunk, esm = false) {
    let raw;
    try {
        raw = thunk();
    } catch (err) {
        // TODO(alexkirsz) This can happen when a client-side module tries to load
        // an external module we don't provide a shim for (e.g. querystring, url).
        // For now, we fail semi-silently, but in the future this should be a
        // compilation error.
        throw new Error(`Failed to load external module ${id}: ${err}`);
    }
    if (!esm || raw.__esModule) {
        return raw;
    }
    return interopEsm(raw, createNS(raw), true);
}
externalRequire.resolve = (id, options)=>{
    return require.resolve(id, options);
};
contextPrototype.x = externalRequire;
/* eslint-disable @typescript-eslint/no-unused-vars */ const path = require('path');
const relativePathToRuntimeRoot = path.relative(RUNTIME_PUBLIC_PATH, '.');
// Compute the relative path to the `distDir`.
const relativePathToDistRoot = path.join(relativePathToRuntimeRoot, RELATIVE_ROOT_PATH);
const RUNTIME_ROOT = path.resolve(__filename, relativePathToRuntimeRoot);
// Compute the absolute path to the root, by stripping distDir from the absolute path to this file.
const ABSOLUTE_ROOT = path.resolve(__filename, relativePathToDistRoot);
/**
 * Returns an absolute path to the given module path.
 * Module path should be relative, either path to a file or a directory.
 *
 * This fn allows to calculate an absolute path for some global static values, such as
 * `__dirname` or `import.meta.url` that Turbopack will not embeds in compile time.
 * See ImportMetaBinding::code_generation for the usage.
 */ function resolveAbsolutePath(modulePath) {
    if (modulePath) {
        return path.join(ABSOLUTE_ROOT, modulePath);
    }
    return ABSOLUTE_ROOT;
}
Context.prototype.P = resolveAbsolutePath;
/* eslint-disable @typescript-eslint/no-unused-vars */ /// <reference path="../shared/runtime/runtime-utils.ts" />
function readWebAssemblyAsResponse(path) {
    const { createReadStream } = require('fs');
    const { Readable } = require('stream');
    const stream = createReadStream(path);
    // @ts-ignore unfortunately there's a slight type mismatch with the stream.
    return new Response(Readable.toWeb(stream), {
        headers: {
            'content-type': 'application/wasm'
        }
    });
}
async function compileWebAssemblyFromPath(path) {
    const response = readWebAssemblyAsResponse(path);
    return await WebAssembly.compileStreaming(response);
}
async function instantiateWebAssemblyFromPath(path, importsObj) {
    const response = readWebAssemblyAsResponse(path);
    const { instance } = await WebAssembly.instantiateStreaming(response, importsObj);
    return instance.exports;
}
/* eslint-disable @typescript-eslint/no-unused-vars */ /// <reference path="../../shared/runtime/runtime-utils.ts" />
/// <reference path="../../shared-node/base-externals-utils.ts" />
/// <reference path="../../shared-node/node-externals-utils.ts" />
/// <reference path="../../shared-node/node-wasm-utils.ts" />
/// <reference path="./nodejs-globals.d.ts" />
/**
 * Base Node.js runtime shared between production and development.
 * Contains chunk loading, module caching, and other non-HMR functionality.
 */ process.env.TURBOPACK = '1';
const url = require('url');
const moduleFactories = new Map();
const moduleCache = Object.create(null);
/**
 * Returns an absolute path to the given module's id.
 */ function resolvePathFromModule(moduleId) {
    const exported = this.r(moduleId);
    const exportedPath = exported?.default ?? exported;
    if (typeof exportedPath !== 'string') {
        return exported;
    }
    const strippedAssetPrefix = exportedPath.slice(ASSET_PREFIX.length);
    const resolved = path.resolve(RUNTIME_ROOT, strippedAssetPrefix);
    return url.pathToFileURL(resolved).href;
}
/**
 * Exports a URL value. No suffix is added in Node.js runtime.
 */ function exportUrl(urlValue, id) {
    exportValue.call(this, urlValue, id);
}
function loadRuntimeChunk(sourcePath, chunkData) {
    if (typeof chunkData === 'string') {
        loadRuntimeChunkPath(sourcePath, chunkData);
    } else {
        loadRuntimeChunkPath(sourcePath, chunkData.path);
    }
}
const loadedChunks = new Set();
const unsupportedLoadChunk = Promise.resolve(undefined);
const loadedChunk = Promise.resolve(undefined);
const chunkCache = new Map();
function clearChunkCache() {
    chunkCache.clear();
    loadedChunks.clear();
}
function loadRuntimeChunkPath(sourcePath, chunkPath) {
    if (!isJs(chunkPath)) {
        // We only support loading JS chunks in Node.js.
        // This branch can be hit when trying to load a CSS chunk.
        return;
    }
    if (loadedChunks.has(chunkPath)) {
        return;
    }
    try {
        const resolved = path.resolve(RUNTIME_ROOT, chunkPath);
        const chunkModules = requireChunk(chunkPath);
        installCompressedModuleFactories(chunkModules, 0, moduleFactories);
        loadedChunks.add(chunkPath);
    } catch (cause) {
        let errorMessage = `Failed to load chunk ${chunkPath}`;
        if (sourcePath) {
            errorMessage += ` from runtime for chunk ${sourcePath}`;
        }
        const error = new Error(errorMessage, {
            cause
        });
        error.name = 'ChunkLoadError';
        throw error;
    }
}
function loadChunkAsync(chunkData) {
    const chunkPath = typeof chunkData === 'string' ? chunkData : chunkData.path;
    if (!isJs(chunkPath)) {
        // We only support loading JS chunks in Node.js.
        // This branch can be hit when trying to load a CSS chunk.
        return unsupportedLoadChunk;
    }
    let entry = chunkCache.get(chunkPath);
    if (entry === undefined) {
        try {
            // resolve to an absolute path to simplify `require` handling
            const resolved = path.resolve(RUNTIME_ROOT, chunkPath);
            // TODO: consider switching to `import()` to enable concurrent chunk loading and async file io
            // However this is incompatible with hot reloading (since `import` doesn't use the require cache)
            const chunkModules = requireChunk(chunkPath);
            installCompressedModuleFactories(chunkModules, 0, moduleFactories);
            entry = loadedChunk;
        } catch (cause) {
            const errorMessage = `Failed to load chunk ${chunkPath} from module ${this.m.id}`;
            const error = new Error(errorMessage, {
                cause
            });
            error.name = 'ChunkLoadError';
            // Cache the failure promise, future requests will also get this same rejection
            entry = Promise.reject(error);
        }
        chunkCache.set(chunkPath, entry);
    }
    // TODO: Return an instrumented Promise that React can use instead of relying on referential equality.
    return entry;
}
contextPrototype.l = loadChunkAsync;
function loadChunkAsyncByUrl(chunkUrl) {
    const path1 = url.fileURLToPath(new URL(chunkUrl, RUNTIME_ROOT));
    return loadChunkAsync.call(this, path1);
}
contextPrototype.L = loadChunkAsyncByUrl;
function loadWebAssembly(chunkPath, _edgeModule, imports) {
    const resolved = path.resolve(RUNTIME_ROOT, chunkPath);
    return instantiateWebAssemblyFromPath(resolved, imports);
}
contextPrototype.w = loadWebAssembly;
function loadWebAssemblyModule(chunkPath, _edgeModule) {
    const resolved = path.resolve(RUNTIME_ROOT, chunkPath);
    return compileWebAssemblyFromPath(resolved);
}
contextPrototype.u = loadWebAssemblyModule;
/**
 * Creates a Node.js worker thread by instantiating the given WorkerConstructor
 * with the appropriate path and options, including forwarded globals.
 *
 * @param WorkerConstructor The Worker constructor from worker_threads
 * @param workerPath Path to the worker entry chunk
 * @param workerOptions options to pass to the Worker constructor (optional)
 */ function createWorker(WorkerConstructor, workerPath, workerOptions) {
    // Build the forwarded globals object
    const forwardedGlobals = {};
    for (const name of WORKER_FORWARDED_GLOBALS){
        forwardedGlobals[name] = globalThis[name];
    }
    // Merge workerData with forwarded globals
    const existingWorkerData = workerOptions?.workerData || {};
    const options = {
        ...workerOptions,
        workerData: {
            ...typeof existingWorkerData === 'object' ? existingWorkerData : {},
            __turbopack_globals__: forwardedGlobals
        }
    };
    return new WorkerConstructor(workerPath, options);
}
const regexJsUrl = /\.js(?:\?[^#]*)?(?:#.*)?$/;
/**
 * Checks if a given path/URL ends with .js, optionally followed by ?query or #fragment.
 */ function isJs(chunkUrlOrPath) {
    return regexJsUrl.test(chunkUrlOrPath);
}
/* eslint-disable @typescript-eslint/no-unused-vars */ /// <reference path="./runtime-base.ts" />
/**
 * Production Node.js runtime.
 * Uses ModuleWithDirection and simple module instantiation without HMR support.
 */ // moduleCache and moduleFactories are declared in runtime-base.ts
// this is read in runtime-utils.ts so it creates a module with direction for hmr
createModuleWithDirectionFlag = true;
const nodeContextPrototype = Context.prototype;
nodeContextPrototype.q = exportUrl;
nodeContextPrototype.M = moduleFactories;
// Cast moduleCache to ModuleWithDirection for production mode
nodeContextPrototype.c = moduleCache;
nodeContextPrototype.R = resolvePathFromModule;
nodeContextPrototype.b = createWorker;
nodeContextPrototype.C = clearChunkCache;
function instantiateModule(id, sourceType, sourceData) {
    const moduleFactory = moduleFactories.get(id);
    if (typeof moduleFactory !== 'function') {
        // This can happen if modules incorrectly handle HMR disposes/updates,
        // e.g. when they keep a `setTimeout` around which still executes old code
        // and contains e.g. a `require("something")` call.
        throw new Error(factoryNotAvailableMessage(id, sourceType, sourceData));
    }
    const module1 = createModuleWithDirection(id);
    const exports = module1.exports;
    moduleCache[id] = module1;
    const context = new Context(module1, exports);
    // NOTE(alexkirsz) This can fail when the module encounters a runtime error.
    try {
        moduleFactory(context, module1, exports);
    } catch (error) {
        module1.error = error;
        throw error;
    }
    ;
    module1.loaded = true;
    if (module1.namespaceObject && module1.exports !== module1.namespaceObject) {
        // in case of a circular dependency: cjs1 -> esm2 -> cjs1
        interopEsm(module1.exports, module1.namespaceObject);
    }
    return module1;
}
/**
 * Retrieves a module from the cache, or instantiate it if it is not cached.
 */ // @ts-ignore
function getOrInstantiateModuleFromParent(id, sourceModule) {
    const module1 = moduleCache[id];
    if (module1) {
        if (module1.error) {
            throw module1.error;
        }
        return module1;
    }
    return instantiateModule(id, SourceType.Parent, sourceModule.id);
}
/**
 * Instantiates a runtime module.
 */ function instantiateRuntimeModule(chunkPath, moduleId) {
    return instantiateModule(moduleId, SourceType.Runtime, chunkPath);
}
/**
 * Retrieves a module from the cache, or instantiate it as a runtime module if it is not cached.
 */ // @ts-ignore TypeScript doesn't separate this module space from the browser runtime
function getOrInstantiateRuntimeModule(chunkPath, moduleId) {
    const module1 = moduleCache[moduleId];
    if (module1) {
        if (module1.error) {
            throw module1.error;
        }
        return module1;
    }
    return instantiateRuntimeModule(chunkPath, moduleId);
}
module.exports = (sourcePath)=>({
        m: (id)=>getOrInstantiateRuntimeModule(sourcePath, id),
        c: (chunkData)=>loadRuntimeChunk(sourcePath, chunkData)
    });


//# sourceMappingURL=%5Bturbopack%5D_runtime.js.map

  function requireChunk(chunkPath) {
    switch(chunkPath) {
      case "server/chunks/ssr/[root-of-the-server]__05eeslh._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__05eeslh._.js");
      case "server/chunks/ssr/[root-of-the-server]__09z7o2x._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__09z7o2x._.js");
      case "server/chunks/ssr/[root-of-the-server]__0rrm~-q._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0rrm~-q._.js");
      case "server/chunks/ssr/[root-of-the-server]__0w~2afx._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0w~2afx._.js");
      case "server/chunks/ssr/[turbopack]_runtime.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[turbopack]_runtime.js");
      case "server/chunks/ssr/_0z73109._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0z73109._.js");
      case "server/chunks/ssr/_next-internal_server_app__not-found_page_actions_0eq97pa.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app__not-found_page_actions_0eq97pa.js");
      case "server/chunks/ssr/node_modules_09w7yel._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_09w7yel._.js");
      case "server/chunks/ssr/node_modules_next_dist_0h9llsw._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_0h9llsw._.js");
      case "server/chunks/ssr/node_modules_next_dist_0jk5ehi._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_0jk5ehi._.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_0inhx6q._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_0inhx6q._.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_forbidden_0ghu-f7.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_forbidden_0ghu-f7.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_unauthorized_0cjv-23.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_unauthorized_0cjv-23.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0qp4u6g.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0qp4u6g.js");
      case "server/chunks/ssr/src_app_layout_tsx_0fhx__n._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/src_app_layout_tsx_0fhx__n._.js");
      case "server/chunks/ssr/[root-of-the-server]__0~xv1q1._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0~xv1q1._.js");
      case "server/chunks/ssr/_0qaowzj._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0qaowzj._.js");
      case "server/chunks/ssr/_10zgynx._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_10zgynx._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_articles_[id]_page_actions_0~78p7z.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_articles_[id]_page_actions_0~78p7z.js");
      case "server/chunks/ssr/node_modules_next_0w2y7fz._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_0w2y7fz._.js");
      case "server/chunks/ssr/node_modules_next_dist_0t-hj0x._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_0t-hj0x._.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_global-error_0lgvd_..js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_global-error_0lgvd_..js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_08u16.m.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_08u16.m.js");
      case "server/chunks/ssr/src_0vrnsp9._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/src_0vrnsp9._.js");
      case "server/chunks/ssr/[root-of-the-server]__0ss7-9y._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0ss7-9y._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_articles_new_page_actions_0pmlwo6.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_articles_new_page_actions_0pmlwo6.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_06m-c~n.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_06m-c~n.js");
      case "server/chunks/ssr/[root-of-the-server]__0uhsu.c._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0uhsu.c._.js");
      case "server/chunks/ssr/_0az14fs._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0az14fs._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_articles_page_actions_01h2.ie.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_articles_page_actions_01h2.ie.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_09swcq1.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_09swcq1.js");
      case "server/chunks/ssr/[root-of-the-server]__022qn4j._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__022qn4j._.js");
      case "server/chunks/ssr/_0p06kip._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0p06kip._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_categories_page_actions_03in7vu.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_categories_page_actions_03in7vu.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0d4sd9g.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0d4sd9g.js");
      case "server/chunks/ssr/[root-of-the-server]__06.8pv-._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__06.8pv-._.js");
      case "server/chunks/ssr/_0g-ulw0._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0g-ulw0._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_collections_[id]_page_actions_0y13gvs.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_collections_[id]_page_actions_0y13gvs.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0~h~tt6.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0~h~tt6.js");
      case "server/chunks/ssr/[root-of-the-server]__0hsk7sp._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0hsk7sp._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_collections_new_page_actions_0tix12o.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_collections_new_page_actions_0tix12o.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_05zt9kg.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_05zt9kg.js");
      case "server/chunks/ssr/[root-of-the-server]__12s5g.d._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__12s5g.d._.js");
      case "server/chunks/ssr/_0wm~h4p._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0wm~h4p._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_collections_page_actions_0km83xo.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_collections_page_actions_0km83xo.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0tcst4y.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0tcst4y.js");
      case "server/chunks/ssr/[root-of-the-server]__13hf_52._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__13hf_52._.js");
      case "server/chunks/ssr/_0mb8mo1._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0mb8mo1._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_comments_page_actions_1196r3o.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_comments_page_actions_1196r3o.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0fm091q.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0fm091q.js");
      case "server/chunks/ssr/[root-of-the-server]__0_pgbj5._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0_pgbj5._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_feedback_page_actions_0bfdmv5.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_feedback_page_actions_0bfdmv5.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0fx0k_d.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0fx0k_d.js");
      case "server/chunks/ssr/src_app_(admin)_admin_feedback_page_tsx_124s5is._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/src_app_(admin)_admin_feedback_page_tsx_124s5is._.js");
      case "server/chunks/ssr/[root-of-the-server]__0056-j_._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0056-j_._.js");
      case "server/chunks/ssr/_0nwn1rx._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0nwn1rx._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_games_[id]_page_actions_0dio_hj.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_games_[id]_page_actions_0dio_hj.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_11imm58.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_11imm58.js");
      case "server/chunks/ssr/[root-of-the-server]__0cf4lro._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0cf4lro._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_games_new_page_actions_0vsd79y.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_games_new_page_actions_0vsd79y.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0d9o4t0.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0d9o4t0.js");
      case "server/chunks/ssr/[root-of-the-server]__02.1__s._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__02.1__s._.js");
      case "server/chunks/ssr/_10g8p1a._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_10g8p1a._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_games_page_actions_13sfvr..js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_games_page_actions_13sfvr..js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_08spuir.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_08spuir.js");
      case "server/chunks/ssr/[root-of-the-server]__09098fe._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__09098fe._.js");
      case "server/chunks/ssr/_0jybf4r._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0jybf4r._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_layout_page_actions_06-crye.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_layout_page_actions_06-crye.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_04n-f6..js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_04n-f6..js");
      case "server/chunks/ssr/[root-of-the-server]__0aqm88u._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0aqm88u._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_page_actions_0lkt9et.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_page_actions_0lkt9et.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0-vx9bx.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0-vx9bx.js");
      case "server/chunks/ssr/src_app_(admin)_admin_page_tsx_0qtbgp~._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/src_app_(admin)_admin_page_tsx_0qtbgp~._.js");
      case "server/chunks/ssr/[root-of-the-server]__1315xiz._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1315xiz._.js");
      case "server/chunks/ssr/_0xyw4fz._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0xyw4fz._.js");
      case "server/chunks/ssr/_next-internal_server_app_(admin)_admin_settings_page_actions_02qeuzn.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(admin)_admin_settings_page_actions_02qeuzn.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_04xl2mc.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_04xl2mc.js");
      case "server/chunks/ssr/[root-of-the-server]__0ag.jhe._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0ag.jhe._.js");
      case "server/chunks/ssr/_02bbvk6._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_02bbvk6._.js");
      case "server/chunks/ssr/_0l-9ccn._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0l-9ccn._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_articles_[slug]_page_actions_0gfasg~.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_articles_[slug]_page_actions_0gfasg~.js");
      case "server/chunks/ssr/node_modules_@swc_helpers_cjs__interop_require_default_cjs_11~q6fv._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_@swc_helpers_cjs__interop_require_default_cjs_11~q6fv._.js");
      case "server/chunks/ssr/node_modules_next_dist_0xd_0os._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_0xd_0os._.js");
      case "server/chunks/ssr/node_modules_next_dist_11dij6w._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_11dij6w._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0zwapc4.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0zwapc4.js");
      case "server/chunks/ssr/[root-of-the-server]__129t7.4._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__129t7.4._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_articles_page_actions_0z_qvec.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_articles_page_actions_0z_qvec.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0k5-pg~.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0k5-pg~.js");
      case "server/chunks/ssr/[root-of-the-server]__00m.2jx._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__00m.2jx._.js");
      case "server/chunks/ssr/_0koskrj._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0koskrj._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_category_[slug]_page_actions_0-5mf5g.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_category_[slug]_page_actions_0-5mf5g.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0z9orli.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0z9orli.js");
      case "server/chunks/ssr/[root-of-the-server]__0e345gx._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0e345gx._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_collection_[slug]_page_actions_11.43g0.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_collection_[slug]_page_actions_11.43g0.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_11iv-10.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_11iv-10.js");
      case "server/chunks/ssr/[root-of-the-server]__0r87ze.._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0r87ze.._.js");
      case "server/chunks/ssr/_06r_vdh._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_06r_vdh._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_games_[slug]_page_actions_0l6948l.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_games_[slug]_page_actions_0l6948l.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0n5z_k9.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0n5z_k9.js");
      case "server/chunks/ssr/[root-of-the-server]__0xq147i._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0xq147i._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_page_actions_0wpzz4j.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_page_actions_0wpzz4j.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0ri3hsq.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0ri3hsq.js");
      case "server/chunks/ssr/[root-of-the-server]__0ebwwm5._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0ebwwm5._.js");
      case "server/chunks/ssr/_0zw0hrh._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_0zw0hrh._.js");
      case "server/chunks/ssr/_next-internal_server_app_(frontend)_search_page_actions_0jjym4n.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_(frontend)_search_page_actions_0jjym4n.js");
      case "server/chunks/ssr/node_modules_next_dist_11bk~bs._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_11bk~bs._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0b.0.6y.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0b.0.6y.js");
      case "server/chunks/ssr/[root-of-the-server]__0j0clw_._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0j0clw_._.js");
      case "server/chunks/ssr/[root-of-the-server]__0tc2fex._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0tc2fex._.js");
      case "server/chunks/ssr/_next-internal_server_app__global-error_page_actions_0k77kol.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app__global-error_page_actions_0k77kol.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_03-z2qq.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_03-z2qq.js");
      case "server/chunks/[root-of-the-server]__00sjxv_._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__00sjxv_._.js");
      case "server/chunks/[root-of-the-server]__0j8-xkl._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0j8-xkl._.js");
      case "server/chunks/[turbopack]_runtime.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[turbopack]_runtime.js");
      case "server/chunks/_0_31qx~._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_0_31qx~._.js");
      case "server/chunks/_next-internal_server_app_api_admin_articles_[id]_route_actions_0ocw2~g.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_articles_[id]_route_actions_0ocw2~g.js");
      case "server/chunks/node_modules_zod_v4_classic_external_131y~ke.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/node_modules_zod_v4_classic_external_131y~ke.js");
      case "server/chunks/src_lib_api_ts_0iqiveo._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/src_lib_api_ts_0iqiveo._.js");
      case "server/chunks/[root-of-the-server]__07.8hhr._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__07.8hhr._.js");
      case "server/chunks/_0vuxjyn._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_0vuxjyn._.js");
      case "server/chunks/_next-internal_server_app_api_admin_articles_route_actions_0y9z6sp.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_articles_route_actions_0y9z6sp.js");
      case "server/chunks/[root-of-the-server]__0_03xm9._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0_03xm9._.js");
      case "server/chunks/_next-internal_server_app_api_admin_categories_[id]_route_actions_108xcdd.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_categories_[id]_route_actions_108xcdd.js");
      case "server/chunks/[root-of-the-server]__0rdjnjd._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0rdjnjd._.js");
      case "server/chunks/_next-internal_server_app_api_admin_categories_reorder_route_actions_095~h-f.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_categories_reorder_route_actions_095~h-f.js");
      case "server/chunks/[root-of-the-server]__06ma-0a._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__06ma-0a._.js");
      case "server/chunks/_030mbln._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_030mbln._.js");
      case "server/chunks/_next-internal_server_app_api_admin_categories_route_actions_0y3dem7.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_categories_route_actions_0y3dem7.js");
      case "server/chunks/[root-of-the-server]__0_h8sgc._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0_h8sgc._.js");
      case "server/chunks/_next-internal_server_app_api_admin_collections_[id]_route_actions_0-_j.ef.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_collections_[id]_route_actions_0-_j.ef.js");
      case "server/chunks/[root-of-the-server]__0._wvyg._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0._wvyg._.js");
      case "server/chunks/_0jh-o40._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_0jh-o40._.js");
      case "server/chunks/_next-internal_server_app_api_admin_collections_route_actions_0udhg57.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_collections_route_actions_0udhg57.js");
      case "server/chunks/[root-of-the-server]__0u~wxot._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0u~wxot._.js");
      case "server/chunks/_next-internal_server_app_api_admin_comments_[id]_route_actions_0-hx3-k.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_comments_[id]_route_actions_0-hx3-k.js");
      case "server/chunks/[root-of-the-server]__0mbmeq5._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0mbmeq5._.js");
      case "server/chunks/_next-internal_server_app_api_admin_comments_route_actions_05m2f7x.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_comments_route_actions_05m2f7x.js");
      case "server/chunks/[root-of-the-server]__0-64~5n._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0-64~5n._.js");
      case "server/chunks/_next-internal_server_app_api_admin_dashboard_route_actions_0wbbc8b.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_dashboard_route_actions_0wbbc8b.js");
      case "server/chunks/[root-of-the-server]__01nbl63._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__01nbl63._.js");
      case "server/chunks/_next-internal_server_app_api_admin_feedback_route_actions_0jpzfqj.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_feedback_route_actions_0jpzfqj.js");
      case "server/chunks/[root-of-the-server]__0ptflps._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0ptflps._.js");
      case "server/chunks/_next-internal_server_app_api_admin_games_[id]_homepage_route_actions_08dlo-p.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_games_[id]_homepage_route_actions_08dlo-p.js");
      case "server/chunks/[root-of-the-server]__0titdif._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0titdif._.js");
      case "server/chunks/_next-internal_server_app_api_admin_games_[id]_route_actions_0v9ud.l.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_games_[id]_route_actions_0v9ud.l.js");
      case "server/chunks/[root-of-the-server]__09v.1g5._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__09v.1g5._.js");
      case "server/chunks/_next-internal_server_app_api_admin_games_[id]_status_route_actions_0swwzab.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_games_[id]_status_route_actions_0swwzab.js");
      case "server/chunks/[root-of-the-server]__0ba_lah._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0ba_lah._.js");
      case "server/chunks/_next-internal_server_app_api_admin_games_batch-status_route_actions_0wyxz25.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_games_batch-status_route_actions_0wyxz25.js");
      case "server/chunks/[root-of-the-server]__0-m5gso._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0-m5gso._.js");
      case "server/chunks/_next-internal_server_app_api_admin_games_route_actions_0z-ci4p.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_games_route_actions_0z-ci4p.js");
      case "server/chunks/0zjb_server_app_api_admin_layout_[zoneKey]_reorder_route_actions_0c9t5mq.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/0zjb_server_app_api_admin_layout_[zoneKey]_reorder_route_actions_0c9t5mq.js");
      case "server/chunks/[root-of-the-server]__1029x93._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__1029x93._.js");
      case "server/chunks/[root-of-the-server]__11_rn.c._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__11_rn.c._.js");
      case "server/chunks/_next-internal_server_app_api_admin_layout_[zoneKey]_route_actions_109lul5.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_layout_[zoneKey]_route_actions_109lul5.js");
      case "server/chunks/0zjb_server_app_api_admin_layout_blocks_[blockId]_route_actions_0~2t59b.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/0zjb_server_app_api_admin_layout_blocks_[blockId]_route_actions_0~2t59b.js");
      case "server/chunks/[root-of-the-server]__0hack9b._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0hack9b._.js");
      case "server/chunks/[root-of-the-server]__0ep.q9y._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0ep.q9y._.js");
      case "server/chunks/_next-internal_server_app_api_admin_layout_route_actions_0tubas_.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_layout_route_actions_0tubas_.js");
      case "server/chunks/[root-of-the-server]__06l~1i2._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__06l~1i2._.js");
      case "server/chunks/_0sc51gk._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_0sc51gk._.js");
      case "server/chunks/_next-internal_server_app_api_admin_settings_route_actions_13ms-ys.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_admin_settings_route_actions_13ms-ys.js");
      case "server/chunks/[root-of-the-server]__0dj8sj_._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0dj8sj_._.js");
      case "server/chunks/_next-internal_server_app_api_articles_[slug]_route_actions_0kuepj4.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_articles_[slug]_route_actions_0kuepj4.js");
      case "server/chunks/[root-of-the-server]__0x1j-r~._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0x1j-r~._.js");
      case "server/chunks/_next-internal_server_app_api_articles_route_actions_13wx-a_.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_articles_route_actions_13wx-a_.js");
      case "server/chunks/[root-of-the-server]__0cbsnrn._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0cbsnrn._.js");
      case "server/chunks/_next-internal_server_app_api_categories_route_actions_0qw-f-9.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_categories_route_actions_0qw-f-9.js");
      case "server/chunks/[root-of-the-server]__0p88h3o._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0p88h3o._.js");
      case "server/chunks/_next-internal_server_app_api_collections_route_actions_0.oxdfu.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_collections_route_actions_0.oxdfu.js");
      case "server/chunks/[root-of-the-server]__0bwh-lh._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0bwh-lh._.js");
      case "server/chunks/_next-internal_server_app_api_comments_route_actions_0~yvbbl.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_comments_route_actions_0~yvbbl.js");
      case "server/chunks/[root-of-the-server]__0.25fju._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0.25fju._.js");
      case "server/chunks/_next-internal_server_app_api_feedback_route_actions_0bigvl-.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_feedback_route_actions_0bigvl-.js");
      case "server/chunks/[root-of-the-server]__0zt4-2~._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0zt4-2~._.js");
      case "server/chunks/_next-internal_server_app_api_games_[slug]_play_route_actions_0qy9m~-.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_games_[slug]_play_route_actions_0qy9m~-.js");
      case "server/chunks/[root-of-the-server]__0_26avs._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0_26avs._.js");
      case "server/chunks/_next-internal_server_app_api_games_[slug]_route_actions_10-mr8f.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_games_[slug]_route_actions_10-mr8f.js");
      case "server/chunks/[root-of-the-server]__0f3alvu._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0f3alvu._.js");
      case "server/chunks/_next-internal_server_app_api_games_route_actions_0er6tvi.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_games_route_actions_0er6tvi.js");
      case "server/chunks/[root-of-the-server]__0dw.k2l._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0dw.k2l._.js");
      case "server/chunks/_next-internal_server_app_api_layout_route_actions_03aawf-.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_layout_route_actions_03aawf-.js");
      case "server/chunks/[root-of-the-server]__0clesac._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0clesac._.js");
      case "server/chunks/_next-internal_server_app_api_settings_public_route_actions_0t9~qy0.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_settings_public_route_actions_0t9~qy0.js");
      case "server/chunks/[root-of-the-server]__025uw4g._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__025uw4g._.js");
      case "server/chunks/[root-of-the-server]__06n9uhm._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__06n9uhm._.js");
      case "server/chunks/_next-internal_server_app_api_upload_presign_route_actions_06osntd.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_upload_presign_route_actions_06osntd.js");
      case "server/chunks/[externals]_next_dist_0arv.vj._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[externals]_next_dist_0arv.vj._.js");
      case "server/chunks/_next-internal_server_app_favicon_ico_route_actions_095lj93.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_favicon_ico_route_actions_095lj93.js");
      case "server/chunks/node_modules_next_dist_esm_build_templates_app-route_0m.429v.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/node_modules_next_dist_esm_build_templates_app-route_0m.429v.js");
      case "server/chunks/[root-of-the-server]__0o_xdiu._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0o_xdiu._.js");
      case "server/chunks/_next-internal_server_app_robots_txt_route_actions_0o-41u5.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_robots_txt_route_actions_0o-41u5.js");
      case "server/chunks/[root-of-the-server]__0o5s4zp._.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0o5s4zp._.js");
      case "server/chunks/_next-internal_server_app_sitemap_xml_route_actions_036gxb_.js": return require("/Users/ymm/Games/one-station/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_sitemap_xml_route_actions_036gxb_.js");
      default:
        throw new Error(`Not found ${chunkPath}`);
    }
  }
