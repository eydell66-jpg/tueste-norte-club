var RUNTIME_PUBLIC_PATH = "server/chunks/ssr/[turbopack]_runtime.js";
var RELATIVE_ROOT_PATH = "..";
var ASSET_PREFIX = "/_next/";
// Apply forwarded globals from workerData if running in a worker thread
if (typeof require !== 'undefined') {
    try {
        var { workerData } = require('worker_threads');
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
/// <reference path="./async-module.ts" />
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
/**
 * Maps module IDs to the factory functions that instantiate them.
 */ const moduleFactories = new Map();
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
contextPrototype.M = moduleFactories;
const hasOwnProperty = Object.prototype.hasOwnProperty;
const toStringTag = typeof Symbol !== 'undefined' && Symbol.toStringTag;
function defineProp(obj, name, options) {
    if (!hasOwnProperty.call(obj, name)) Object.defineProperty(obj, name, options);
}
/**
 * Returns the cached module for `id`, or `undefined` if it has not been
 * instantiated yet. Rethrows the error if the module's factory threw.
 */ function getCachedModule(moduleCache, id) {
    const module = moduleCache.get(id);
    if (module?.error) {
        throw module.error;
    }
    return module;
}
function getOverwrittenModule(moduleCache, id) {
    let module = moduleCache.get(id);
    if (module === undefined) {
        if (createModuleWithDirectionFlag) {
            // set in development modes for hmr support
            module = createModuleWithDirection(id);
        } else {
            module = createModuleObject(id);
        }
        moduleCache.set(id, module);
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
 * Terminates a module's group of entries in an {@link EsmReexports} list.
 */ const REEXPORT_GROUP_END = 0;
/**
 * Adds the getters to the exports object.
 */ function esm(exports, bindings, dynamic) {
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
    // The properties defined above are already non-configurable and
    // non-writable, so the namespace's existing exports are effectively
    // immutable. Sealing additionally makes the object non-extensible, matching
    // real ESM-namespace semantics. Modules with dynamic re-exports
    // (`export *` from a CommonJS module) must stay extensible so the dynamic
    // export proxy can surface keys discovered at runtime, so skip the seal for
    // them.
    if (!dynamic) Object.seal(exports);
}
/**
 * Makes the module an ESM with exports
 */ function esmExport(bindings, id, dynamic) {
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
    esm(exports, bindings, dynamic);
}
contextPrototype.s = esmExport;
/**
 * Registers re-exports that all forward to properties of other modules.
 *
 * This is a compact spelling of the pattern
 *
 * ```js
 * var ns = context.i(moduleId)
 * context.s([exportName, () => ns[importedName], ...])
 * ```
 *
 * The list is a flat sequence of groups. Each group starts with the source the exports come from,
 * followed by that group's entries, and is terminated by the `0` sentinel (or the end of the list).
 *
 * The group head is either a **module id**, which is instantiated here:
 *
 * ```js
 * context.S([
 *   76061, 'default', 'f', 'named', 'A', 0,
 *   29842, 'otherModule', 'f',
 * ])
 * ```
 *
 * or the **namespace value** of a module that has already been imported, which is used directly:
 *
 * ```js
 * var ns1 = context.i(76061)
 * context.S([ns1, 'default', 'f', 'named', 'A'])
 * ```
 *
 * The producer picks the namespace form when it has generated the import anyway -- because some
 * later import must not be reordered past it -- so nothing is instantiated twice. The two are told
 * apart by type: a module id is always a string or number. A CommonJS function export produces a
 * callable namespace value, so namespace heads can be functions as well as objects.
 *
 * Entries are `exportName, importedName` pairs, except when a group holds exactly one string. That
 * string is then a comma-joined list of the same pairs, which saves the repeated quoting:
 *
 * ```js
 * context.S([
 *   76061, 'default,f,named,A', 0,
 *   29842, 'otherModule,f',
 * ])
 * ```
 *
 * The producer picks that spelling independently for each group whose names contain no commas,
 * since that group's names are recovered by splitting on them.
 *
 * Groups whose head is a module id are instantiated in list order, at the point where the call
 * appears, so the producer must not merge such a group across an import of another module. The
 * destination reuses a source data value or getter descriptor when one exists, falling back to a
 * wrapper getter for dynamic/proxy/inherited properties.
 *
 * `id` names the module the exports belong to when this module was merged into a scope-hoisting
 * group, exactly as it does for {@link EsmExport}.
 *
 * Only the source descriptor's payload (value or getter) is reused. {@link esm} still defines a
 * fresh enumerable, non-configurable destination property, and no source setter is ever forwarded.
 */ function esmReexport(list, id) {
    const bindings = [];
    let i = 0;
    while(i < list.length){
        const head = list[i++];
        const start = i;
        while(i < list.length && list[i] !== REEXPORT_GROUP_END)i++;
        const end = i;
        // Skip the sentinel, if this group was terminated by one rather than by the end of the list.
        i++;
        // Module ids are always strings or numbers. Other values are already-imported namespaces;
        // notably, interop with a CommonJS function export produces a callable namespace function.
        // `esmImport` may return a promise for an async module, but re-exports of async modules keep
        // going through `context.s`, so the producer never routes them here and this stays synchronous.
        const namespace = typeof head === 'string' || typeof head === 'number' ? esmImport.call(this, head) : head;
        if (end - start === 1) {
            const pairs = list[start].split(',');
            for(let j = 0; j < pairs.length; j += 2){
                appendReexportBinding(bindings, pairs[j], namespace, pairs[j + 1]);
            }
        } else {
            for(let j = start; j < end; j += 2){
                appendReexportBinding(bindings, list[j], namespace, list[j + 1]);
            }
        }
    }
    esmExport.call(this, bindings, id);
}
contextPrototype.S = esmReexport;
function appendReexportBinding(bindings, exportedName, namespace, importedName) {
    const descriptor = Reflect.getOwnPropertyDescriptor(namespace, importedName);
    if (descriptor) {
        if ('value' in descriptor) {
            // Code generation only routes immutable imported bindings through this helper, so a data
            // descriptor is a constant export and can be captured once.
            bindings.push(exportedName, BindingTag_Value, descriptor.value);
            return;
        }
        if (descriptor.get) {
            // Accessors remain live by reusing the source getter. `esmReexport` is only called by
            // generated code: every group head is either produced by
            // `this.i` or is the namespace variable from a generated `this.i` call. Every getter on such
            // a namespace is receiver-independent: ESM bindings are compiler-generated arrow functions,
            // and the CommonJS/dynamic-namespace paths create arrows in `createGetter` and
            // `getOwnPropertyDescriptor`. The destination can therefore reuse the exact function instead
            // of allocating another wrapper getter.
            bindings.push(exportedName, descriptor.get);
            return;
        }
    }
    // Dynamic/proxy/inherited CommonJS edge cases may not expose a usable own descriptor.
    bindings.push(exportedName, ()=>namespace[importedName]);
}
function ensureDynamicExports(module, exports) {
    let reexportedObjects = REEXPORTED_OBJECTS.get(module);
    if (!reexportedObjects) {
        REEXPORTED_OBJECTS.set(module, reexportedObjects = []);
        // Returns the re-exported object that provides `prop` as an own property,
        // or `undefined` if none does. The traps share this logic so they always
        // agree on which keys are synthesized from `reexportedObjects`. `default`
        // is never re-exported by `export *`, so it is never synthesized.
        const reexportOwning = (prop)=>{
            if (prop !== 'default') {
                for (const obj of reexportedObjects){
                    if (hasOwnProperty.call(obj, prop)) return obj;
                }
            }
            return undefined;
        };
        // Modules with dynamic re-exports are not sealed by `esm()`, so the
        // target beneath the namespace stays extensible. That is what lets the
        // `ownKeys` and `getOwnPropertyDescriptor` traps legally report keys that
        // exist on `reexportedObjects` but not on the target itself.
        module.exports = module.namespaceObject = new Proxy(exports, {
            get (target, prop) {
                if (hasOwnProperty.call(target, prop) || prop === 'default' || prop === '__esModule') {
                    return Reflect.get(target, prop);
                }
                const obj = reexportOwning(prop);
                return obj && Reflect.get(obj, prop);
            },
            // The namespace is read-only, like a real esm namespace object. The
            // re-exported modules can still mutate their own exports (exposed live
            // via `get`), but mutating the namespace itself is rejected. Refusing
            // here, rather than forwarding to the extensible target, also prevents an
            // assignment/definition from shadowing a dynamic re-export. It also
            // prevents delete from removing a static export.
            set () {
                return false;
            },
            defineProperty () {
                return false;
            },
            deleteProperty () {
                return false;
            },
            // The `has` trap ensures that `'exportName' in starImports` will reflect
            // the truth of whether a key is exported.
            has (target, prop) {
                if (Reflect.has(target, prop)) return true;
                if (prop === 'default' || prop === '__esModule') return false;
                return reexportOwning(prop) !== undefined;
            },
            // ownKeys and getOwnPropertyDescriptor together make the keys enumerable.
            // If a value is returned from `ownKeys` but its property descriptor is
            // not enumerable, it will not be visible to iterator methods.
            // Collectively, they allow code like the following:
            //
            // ```
            // // module.js re-exports dynamic CJS exports
            // export * from './legacyModule.cjs'
            //
            // // from another JS file, reference the re-exported dynamic values
            // import * as Namespace from './module.js'
            // Object.keys(Namespace)
            // ```
            ownKeys (target) {
                const keys = Reflect.ownKeys(target);
                for (const obj of reexportedObjects){
                    for (const key of Reflect.ownKeys(obj)){
                        if (key !== 'default' && !keys.includes(key)) keys.push(key);
                    }
                }
                return keys;
            },
            getOwnPropertyDescriptor (target, prop) {
                const own = Reflect.getOwnPropertyDescriptor(target, prop);
                if (own || prop === 'default' || prop === '__esModule') return own;
                const obj = reexportOwning(prop);
                if (obj) {
                    // Synthetic keys don't exist on the target, so they MUST be
                    // reported as configurable. However the set/delete traps above will
                    // prevent them from actually being changed
                    return {
                        enumerable: true,
                        configurable: true,
                        get: ()=>Reflect.get(obj, prop)
                    };
                }
                return undefined;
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
    const loader = getOrInstantiateModuleFromParent(moduleId, this.m).exports;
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
 */ function moduleContextFactory(ids, mode = 0) {
    const context = this;
    const parentModule = this.m;
    const map = {};
    for(let i = 0; i < ids.length; i += 2){
        const entry = ids[i + 1];
        let id;
        let module;
        if (typeof entry === 'function') {
            // A function is given for a module without an id to load it by: mostly a
            // request that throws an error (e.g. one that can't be resolved), and also an
            // external. As there is no id, `resolve` calls the function too, so that it
            // throws the same error.
            id = module = entry;
        } else {
            id = ()=>entry;
            if (mode === 0) {
                // inlined require implementation, which gives an ignored module empty exports
                module = ()=>entry === undefined ? {} : getOrInstantiateModuleFromParent(entry, parentModule).exports;
            } else if (entry === undefined) {
                module = ()=>Promise.resolve({});
            } else if (mode === 1) {
                // Like `import()`, the module is evaluated asynchronously.
                module = ()=>Promise.resolve().then(()=>esmImport.call(context, entry));
            } else {
                module = ()=>asyncLoader.call(context, entry);
            }
        }
        map[ids[i]] = {
            id,
            module
        };
    }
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
contextPrototype.f = moduleContextFactory;
/**
 * Returns the path of a chunk defined by its data.
 */ function getChunkPath(chunkData) {
    return typeof chunkData === 'string' ? chunkData : chunkData.path;
}
// Load the CompressedModuleFactories of a chunk into the `moduleFactories` Map.
// The flat format alternates one or more module IDs with their factory function.
// Strict factories can be prepended as a nested array.
function installCompressedModuleFactories(chunkModules, offset, newModuleId) {
    let i = offset;
    const strictFactories = chunkModules[i];
    if (Array.isArray(strictFactories)) {
        installCompressedModuleFactories(strictFactories, 0, newModuleId);
        i++;
    }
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
        i = end + 1;
    }
}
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
 * Returns a `file://` URL under a synthetic directory named after `root`
 * (`ROOT` for the project root), for when the real filesystem path is unknown.
 * The root name and path segments are percent-encoded so the result is always
 * a valid file URI.
 */ function placeholderFileUrl(modulePath, root) {
    return `file:///${encodeURIComponent(root ?? 'ROOT')}/${modulePath.split('/').map(encodeURIComponent).join('/')}`;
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
/**
 * Returns an absolute `file://` URL for the given module path, which is
 * relative to the project root or the named `root`.
 *
 * Uses `url.pathToFileURL` so that the resulting URL is a valid file URI on
 * all platforms (forward slashes on Windows, drive letters handled
 * correctly, path segments URL-encoded).
 *
 * The location of a named `root` isn't known at runtime (the output may have
 * been moved away from the sources), so this returns a placeholder URL for it.
 */ function resolveFileUrl(modulePath, root) {
    if (root !== undefined) {
        return placeholderFileUrl(modulePath, root);
    }
    return require('url').pathToFileURL(resolveAbsolutePath(modulePath)).href;
}
Context.prototype.F = resolveFileUrl;
/* eslint-disable @typescript-eslint/no-unused-vars */ /// <reference path="../../shared/runtime/runtime-utils.ts" />
/// <reference path="../../shared-node/base-externals-utils.ts" />
/// <reference path="../../shared-node/node-externals-utils.ts" />
/// <reference path="./nodejs-globals.d.ts" />
/**
 * Base Node.js runtime shared between production and development.
 * Contains chunk loading, module caching, and other non-HMR functionality.
 */ process.env.TURBOPACK = '1';
const url = require('url');
/**
 * Returns an absolute path to the given module's id.
 */ function resolvePathFromModule(moduleId) {
    const exported = getOrInstantiateModuleFromParent(moduleId, this.m).exports;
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
        const chunkModules = requireInlinedChunk(chunkPath);
        installCompressedModuleFactories(chunkModules, 0);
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
        const sourceModuleId = this.m.id;
        // `ensureChunk` is conditionally installed to support lazy dynamic imports during SSR
        // It can be used to call back into turbopack to compile the chunk we are about to reference.
        const ensureChunk = globalThis.__turbopack_ensure_chunk__;
        let ensuring = undefined;
        if (ensureChunk !== undefined) {
            try {
                // Returns `undefined` when the chunk can be required right away.
                ensuring = ensureChunk(chunkPath);
            } catch (error) {
                // Don't cache a failure to compile the chunk, so that the next load
                // retries it.
                return Promise.reject(error);
            }
        }
        if (ensuring === undefined) {
            entry = requireChunk(chunkPath, sourceModuleId);
        } else {
            // The chunk is being compiled on demand before it can be required.
            // Cache the combined promise right away so that every caller (including
            // concurrent ones) gets the same promise for this chunk.
            const ensured = Promise.resolve(ensuring).then(()=>requireChunk(chunkPath, sourceModuleId), (error)=>{
                // Don't cache a failure to compile the chunk, so that the next load
                // retries it.
                if (chunkCache.get(chunkPath) === ensured) {
                    chunkCache.delete(chunkPath);
                }
                throw error;
            });
            entry = ensured;
        }
        chunkCache.set(chunkPath, entry);
    }
    // TODO: Return an instrumented Promise that React can use instead of relying on referential equality.
    return entry;
}
function requireChunk(chunkPath, sourceModuleId) {
    try {
        // resolve to an absolute path to simplify `require` handling
        const resolved = path.resolve(RUNTIME_ROOT, chunkPath);
        // TODO: consider switching to `import()` to enable concurrent chunk loading and async file io
        // However this is incompatible with hot reloading (since `import` doesn't use the require cache)
        const chunkModules = requireInlinedChunk(chunkPath);
        installCompressedModuleFactories(chunkModules, 0);
        return loadedChunk;
    } catch (cause) {
        const errorMessage = `Failed to load chunk ${chunkPath} from module ${sourceModuleId}`;
        const error = new Error(errorMessage, {
            cause
        });
        error.name = 'ChunkLoadError';
        // Cache the failure promise, future requests will also get this same rejection
        return Promise.reject(error);
    }
}
contextPrototype.l = loadChunkAsync;
function loadChunkAsyncByUrl(chunkUrl) {
    const path1 = url.fileURLToPath(new URL(chunkUrl, RUNTIME_ROOT));
    return loadChunkAsync.call(this, path1);
}
contextPrototype.L = loadChunkAsyncByUrl;
// Shared runtime primitive: the root that on-disk chunk paths are resolved
// against. Used by the bundled wasm helper (exposed as `__turbopack_runtime_root__`).
contextPrototype.w = RUNTIME_ROOT;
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
 */ // this is read in runtime-utils.ts so it creates a module with direction for hmr
createModuleWithDirectionFlag = true;
const moduleCache = new Map();
const nodeContextPrototype = Context.prototype;
nodeContextPrototype.q = exportUrl;
nodeContextPrototype.c = moduleCache;
nodeContextPrototype.R = resolvePathFromModule;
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
    moduleCache.set(id, module1);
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
    return getCachedModule(moduleCache, id) ?? instantiateModule(id, SourceType.Parent, sourceModule.id);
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
    return getCachedModule(moduleCache, moduleId) ?? instantiateRuntimeModule(chunkPath, moduleId);
}
module.exports = (sourcePath)=>({
        m: (id)=>getOrInstantiateRuntimeModule(sourcePath, id),
        c: (chunkData)=>loadRuntimeChunk(sourcePath, chunkData)
    });


//# sourceMappingURL=%5Bturbopack%5D_runtime.js.map

  function requireInlinedChunk(chunkPath) {
    switch(chunkPath) {
      case "server/chunks/ssr/[root-of-the-server]__0hf30-c1c1aca._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0hf30-c1c1aca._.js");
      case "server/chunks/ssr/[root-of-the-server]__1j-r73y7003ju._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1j-r73y7003ju._.js");
      case "server/chunks/ssr/[root-of-the-server]__1nqg1-9h4ruvm._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1nqg1-9h4ruvm._.js");
      case "server/chunks/ssr/[root-of-the-server]__1nzjm4joprrl_._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1nzjm4joprrl_._.js");
      case "server/chunks/ssr/[root-of-the-server]__1rj59cb81mge9._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1rj59cb81mge9._.js");
      case "server/chunks/ssr/[turbopack]_runtime.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[turbopack]_runtime.js");
      case "server/chunks/ssr/_next-internal_server_app__not-found_page_actions_mjs_1ghl5fbynabiq._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app__not-found_page_actions_mjs_1ghl5fbynabiq._.js");
      case "server/chunks/ssr/node_modules_0h91jdk0pr40d._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_0h91jdk0pr40d._.js");
      case "server/chunks/ssr/node_modules_0kzwpq3siqgb9._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_0kzwpq3siqgb9._.js");
      case "server/chunks/ssr/node_modules_1wz2zzta1r6v4._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_1wz2zzta1r6v4._.js");
      case "server/chunks/ssr/node_modules_next_dist_0liy_rqkdegxe._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_0liy_rqkdegxe._.js");
      case "server/chunks/ssr/node_modules_next_dist_1dylt_x2lwntt._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_1dylt_x2lwntt._.js");
      case "server/chunks/ssr/node_modules_next_dist_1tvl46c87-b1a._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_1tvl46c87-b1a._.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_1vdct3pkbqi_w._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_1vdct3pkbqi_w._.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_forbidden_0symwr9mbf-fh.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_forbidden_0symwr9mbf-fh.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_not-found_1vvgosrc2w28f.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_not-found_1vvgosrc2w28f.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_unauthorized_0l_sp0xky89qu.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_unauthorized_0l_sp0xky89qu.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_server-async-storage_0t1datokkgym0.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_server-async-storage_0t1datokkgym0.js");
      case "server/chunks/ssr/node_modules_next_dist_compiled_@edge-runtime_cookies_index_1kiz_an963mbg.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_compiled_@edge-runtime_cookies_index_1kiz_an963mbg.js");
      case "server/chunks/ssr/node_modules_next_dist_compiled_@opentelemetry_api_index_1oy1nwhip-98t.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_compiled_@opentelemetry_api_index_1oy1nwhip-98t.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0048lj3x5xrfs.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0048lj3x5xrfs.js");
      case "server/chunks/1daa_@better-auth_kysely-adapter_dist_bun-sqlite-dialect-C1xgdqho_mjs_0jn34sa_u2ko7._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/1daa_@better-auth_kysely-adapter_dist_bun-sqlite-dialect-C1xgdqho_mjs_0jn34sa_u2ko7._.js");
      case "server/chunks/1daa_@better-auth_kysely-adapter_dist_d1-sqlite-dialect-CFQyWgtB_mjs_06cjhxaevdyd9._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/1daa_@better-auth_kysely-adapter_dist_d1-sqlite-dialect-CFQyWgtB_mjs_06cjhxaevdyd9._.js");
      case "server/chunks/1q96_modules_@better-auth_kysely-adapter_dist_node-sqlite-dialect_mjs_05ltt5i9n0aiv._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/1q96_modules_@better-auth_kysely-adapter_dist_node-sqlite-dialect_mjs_05ltt5i9n0aiv._.js");
      case "server/chunks/[root-of-the-server]__01hrgr8aqcy0c._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__01hrgr8aqcy0c._.js");
      case "server/chunks/[root-of-the-server]__0_1r9dcz6349w._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__0_1r9dcz6349w._.js");
      case "server/chunks/[root-of-the-server]__1agpi3agoc0o0._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/[root-of-the-server]__1agpi3agoc0o0._.js");
      case "server/chunks/[turbopack]_runtime.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/[turbopack]_runtime.js");
      case "server/chunks/_0q7578r38ihap._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_0q7578r38ihap._.js");
      case "server/chunks/_0tetb1o9h_dcy._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_0tetb1o9h_dcy._.js");
      case "server/chunks/_next-internal_server_app_api_auth_[___all]_route_actions_mjs_0jgqsg-vf8s2z._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_auth_[___all]_route_actions_mjs_0jgqsg-vf8s2z._.js");
      case "server/chunks/lib_auth_ts_0ai-jfbiq688z._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/lib_auth_ts_0ai-jfbiq688z._.js");
      case "server/chunks/node_modules_19lwbmsfdsufa._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/node_modules_19lwbmsfdsufa._.js");
      case "server/chunks/node_modules_@better-auth_core_dist_1q44dj1kllaud._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/node_modules_@better-auth_core_dist_1q44dj1kllaud._.js");
      case "server/chunks/node_modules_@better-auth_kysely-adapter_dist_index_mjs_1uv7fubeylxww._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/node_modules_@better-auth_kysely-adapter_dist_index_mjs_1uv7fubeylxww._.js");
      case "server/chunks/node_modules_@better-auth_memory-adapter_dist_index_mjs_0dgcqiz_5ztcg._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/node_modules_@better-auth_memory-adapter_dist_index_mjs_0dgcqiz_5ztcg._.js");
      case "server/chunks/node_modules_better-auth_dist_adapters_kysely-adapter_index_mjs_1u-8gniqb8hyv._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/node_modules_better-auth_dist_adapters_kysely-adapter_index_mjs_1u-8gniqb8hyv._.js");
      case "server/chunks/node_modules_next_1oqvkb_d-aofi._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/node_modules_next_1oqvkb_d-aofi._.js");
      case "server/chunks/_1n1-hmmzljmwk._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_1n1-hmmzljmwk._.js");
      case "server/chunks/_next-internal_server_app_api_authtest_route_actions_mjs_06hs84kzd82yx._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_authtest_route_actions_mjs_06hs84kzd82yx._.js");
      case "server/chunks/[externals]__0wc79dh2y394d._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/[externals]__0wc79dh2y394d._.js");
      case "server/chunks/_106s4k1ftn52p._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_106s4k1ftn52p._.js");
      case "server/chunks/_next-internal_server_app_api_dbtest_route_actions_mjs_06kksfaruriin._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_dbtest_route_actions_mjs_06kksfaruriin._.js");
      case "server/chunks/[externals]__0dm6lb7f93m_v._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/[externals]__0dm6lb7f93m_v._.js");
      case "server/chunks/_0061c2q1_b2kh._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_0061c2q1_b2kh._.js");
      case "server/chunks/_next-internal_server_app_api_health_route_actions_mjs_0os8vwk8h-edn._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_health_route_actions_mjs_0os8vwk8h-edn._.js");
      case "server/chunks/_1g85gdrdex5ll._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_1g85gdrdex5ll._.js");
      case "server/chunks/_next-internal_server_app_api_ping_route_actions_mjs_1iag7qhvx9-v5._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_api_ping_route_actions_mjs_1iag7qhvx9-v5._.js");
      case "server/chunks/ssr/[root-of-the-server]__0g1ufniswh8gd._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0g1ufniswh8gd._.js");
      case "server/chunks/ssr/_1z3ypdvh4x76x._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_1z3ypdvh4x76x._.js");
      case "server/chunks/ssr/_next-internal_server_app_cafes_page_actions_mjs_16hezik2p56up._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_cafes_page_actions_mjs_16hezik2p56up._.js");
      case "server/chunks/ssr/node_modules_next_dist_client_components_builtin_global-error_0q-w892nagajq.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_client_components_builtin_global-error_0q-w892nagajq.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1d6419lz8k1nq.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1d6419lz8k1nq.js");
      case "server/chunks/ssr/_01y4b1-g5sgjd._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_01y4b1-g5sgjd._.js");
      case "server/chunks/ssr/_next-internal_server_app_cafes_[slug]_page_actions_mjs_0wtrqia9i8qfs._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_cafes_[slug]_page_actions_mjs_0wtrqia9i8qfs._.js");
      case "server/chunks/ssr/node_modules_next_dist_1q92t6109g9-p._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_1q92t6109g9-p._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0qi6592p1nn60.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0qi6592p1nn60.js");
      case "server/chunks/ssr/1daa_@better-auth_kysely-adapter_dist_bun-sqlite-dialect-C1xgdqho_mjs_1qrefagrprmmn._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/1daa_@better-auth_kysely-adapter_dist_bun-sqlite-dialect-C1xgdqho_mjs_1qrefagrprmmn._.js");
      case "server/chunks/ssr/1daa_@better-auth_kysely-adapter_dist_d1-sqlite-dialect-CFQyWgtB_mjs_0-t3nkf6ggq52._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/1daa_@better-auth_kysely-adapter_dist_d1-sqlite-dialect-CFQyWgtB_mjs_0-t3nkf6ggq52._.js");
      case "server/chunks/ssr/1q96_modules_@better-auth_kysely-adapter_dist_node-sqlite-dialect_mjs_1cafho4p06c4v._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/1q96_modules_@better-auth_kysely-adapter_dist_node-sqlite-dialect_mjs_1cafho4p06c4v._.js");
      case "server/chunks/ssr/[externals]_next_dist_compiled_@opentelemetry_api_0e9kh_emcpfed._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[externals]_next_dist_compiled_@opentelemetry_api_0e9kh_emcpfed._.js");
      case "server/chunks/ssr/[root-of-the-server]__0hfuvf0dfu4rp._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0hfuvf0dfu4rp._.js");
      case "server/chunks/ssr/[root-of-the-server]__0hjhx7e1x3ht0._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0hjhx7e1x3ht0._.js");
      case "server/chunks/ssr/[root-of-the-server]__1so-5f7zwj67q._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1so-5f7zwj67q._.js");
      case "server/chunks/ssr/[root-of-the-server]__1v6ws7-lu5xmf._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1v6ws7-lu5xmf._.js");
      case "server/chunks/ssr/_0-m9tuljy7128._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_0-m9tuljy7128._.js");
      case "server/chunks/ssr/_07unhdpxldm2a._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_07unhdpxldm2a._.js");
      case "server/chunks/ssr/_15pcud1fxqz6f._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_15pcud1fxqz6f._.js");
      case "server/chunks/ssr/app_club_clientes_0-yp83tvu3b8y._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/app_club_clientes_0-yp83tvu3b8y._.js");
      case "server/chunks/ssr/app_club_clientes_Boton-Enviar_tsx_1ic7pb852jkww._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/app_club_clientes_Boton-Enviar_tsx_1ic7pb852jkww._.js");
      case "server/chunks/ssr/node_modules_1mtgd3g4aqwfa._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_1mtgd3g4aqwfa._.js");
      case "server/chunks/ssr/node_modules_@better-auth_core_dist_0idpjc8r632_3._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_@better-auth_core_dist_0idpjc8r632_3._.js");
      case "server/chunks/ssr/node_modules_@better-auth_kysely-adapter_dist_index_mjs_0s6lbndlxmc21._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_@better-auth_kysely-adapter_dist_index_mjs_0s6lbndlxmc21._.js");
      case "server/chunks/ssr/node_modules_@better-auth_memory-adapter_dist_index_mjs_179j96gak66g_._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_@better-auth_memory-adapter_dist_index_mjs_179j96gak66g_._.js");
      case "server/chunks/ssr/node_modules_better-auth_dist_adapters_kysely-adapter_index_mjs_0397h2p8i5_pl._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_better-auth_dist_adapters_kysely-adapter_index_mjs_0397h2p8i5_pl._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1ggurbpg8iimp.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1ggurbpg8iimp.js");
      case "server/chunks/ssr/[root-of-the-server]__1_t9gt16-_ivu._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1_t9gt16-_ivu._.js");
      case "server/chunks/ssr/_next-internal_server_app_club_page_actions_mjs_0r_yjkfhvw9n0._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_club_page_actions_mjs_0r_yjkfhvw9n0._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1m__9fzrkqqe-.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1m__9fzrkqqe-.js");
      case "server/chunks/ssr/[root-of-the-server]__0o-b1uu0c4vi9._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0o-b1uu0c4vi9._.js");
      case "server/chunks/ssr/_next-internal_server_app_club_pedidos_page_actions_mjs_1wnthteqdi0fu._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_club_pedidos_page_actions_mjs_1wnthteqdi0fu._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0bxztlwb4n49_.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0bxztlwb4n49_.js");
      case "server/chunks/ssr/[root-of-the-server]__1soqhqsdn5f51._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1soqhqsdn5f51._.js");
      case "server/chunks/ssr/_next-internal_server_app_ejercicios_ejercicio-1_page_actions_mjs_1a0yoo2sdoivd._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_ejercicios_ejercicio-1_page_actions_mjs_1a0yoo2sdoivd._.js");
      case "server/chunks/ssr/components_BotonFavorito_tsx_0op9jg41ihtae._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/components_BotonFavorito_tsx_0op9jg41ihtae._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0rlh246pvmfbh.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0rlh246pvmfbh.js");
      case "server/chunks/ssr/1oeh_server_app_ejercicios_ejercicio-2_metodos_page_actions_mjs_16zvynqlnwh4u._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/1oeh_server_app_ejercicios_ejercicio-2_metodos_page_actions_mjs_16zvynqlnwh4u._.js");
      case "server/chunks/ssr/[root-of-the-server]__0uqnbmswgjove._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0uqnbmswgjove._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1c0__nq6njuto.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1c0__nq6njuto.js");
      case "server/chunks/ssr/1oeh_server_app_ejercicios_ejercicio-2_metodos_[slug]_page_actions_mjs_1b8davsavfkq2._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/1oeh_server_app_ejercicios_ejercicio-2_metodos_[slug]_page_actions_mjs_1b8davsavfkq2._.js");
      case "server/chunks/ssr/[root-of-the-server]__1nnegoo-coaa5._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1nnegoo-coaa5._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1i3_0s6fw0_10.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1i3_0s6fw0_10.js");
      case "server/chunks/ssr/[root-of-the-server]__12m39xh7k44qs._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__12m39xh7k44qs._.js");
      case "server/chunks/ssr/_next-internal_server_app_ejercicios_ejercicio-2_page_actions_mjs_1y0vhd_1bg8u-._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_ejercicios_ejercicio-2_page_actions_mjs_1y0vhd_1bg8u-._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1rdtyrumr14sz.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1rdtyrumr14sz.js");
      case "server/chunks/ssr/1oeh_server_app_ejercicios_ejercicio-3_entradas_page_actions_mjs_064uh9i9lzrw0._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/1oeh_server_app_ejercicios_ejercicio-3_entradas_page_actions_mjs_064uh9i9lzrw0._.js");
      case "server/chunks/ssr/[root-of-the-server]__1z7bs8ccs4d54._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1z7bs8ccs4d54._.js");
      case "server/chunks/ssr/app_ejercicios_ejercicio-3_entradas_error_tsx_00_2fnb3e47rs._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/app_ejercicios_ejercicio-3_entradas_error_tsx_00_2fnb3e47rs._.js");
      case "server/chunks/ssr/app_ejercicios_ejercicio-3_entradas_error_tsx_1kiew_e_pi6d1._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/app_ejercicios_ejercicio-3_entradas_error_tsx_1kiew_e_pi6d1._.js");
      case "server/chunks/ssr/app_ejercicios_ejercicio-3_entradas_loading_tsx_1prcfokazu1k3._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/app_ejercicios_ejercicio-3_entradas_loading_tsx_1prcfokazu1k3._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_08k5x9ffmqwi7.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_08k5x9ffmqwi7.js");
      case "server/chunks/_1mxn_lbuesj3_._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_1mxn_lbuesj3_._.js");
      case "server/chunks/_next-internal_server_app_favicon_ico_route_actions_mjs_1he-h2a9u3d1f._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/_next-internal_server_app_favicon_ico_route_actions_mjs_1he-h2a9u3d1f._.js");
      case "server/chunks/ssr/[root-of-the-server]__218ea2ngluje9._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__218ea2ngluje9._.js");
      case "server/chunks/ssr/_0nqd3czwzltox._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_0nqd3czwzltox._.js");
      case "server/chunks/ssr/_1n5inkhqjcxqe._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_1n5inkhqjcxqe._.js");
      case "server/chunks/ssr/_next-internal_server_app_login_page_actions_mjs_03lmy8_3uyc7r._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_login_page_actions_mjs_03lmy8_3uyc7r._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1fatlty6le1sy.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_1fatlty6le1sy.js");
      case "server/chunks/ssr/_0mvwjoyzjw0sd._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_0mvwjoyzjw0sd._.js");
      case "server/chunks/ssr/_next-internal_server_app_page_actions_mjs_1r5n306aq-fj2._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_page_actions_mjs_1r5n306aq-fj2._.js");
      case "server/chunks/ssr/components_SelectorBolsas_tsx_1nim9cs5sa27-._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/components_SelectorBolsas_tsx_1nim9cs5sa27-._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_04tpgk4fjuqws.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_04tpgk4fjuqws.js");
      case "server/chunks/ssr/[root-of-the-server]__1_nvk-glljjv5._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__1_nvk-glljjv5._.js");
      case "server/chunks/ssr/_0azh0mhv2y_qo._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_0azh0mhv2y_qo._.js");
      case "server/chunks/ssr/_next-internal_server_app_registro_page_actions_mjs_15qm45j4ju-5c._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app_registro_page_actions_mjs_15qm45j4ju-5c._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0el5fmgkij2eh.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_0el5fmgkij2eh.js");
      case "server/chunks/ssr/[root-of-the-server]__0954o-19g2le2._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0954o-19g2le2._.js");
      case "server/chunks/ssr/[root-of-the-server]__0lbldbsj3vlk7._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__0lbldbsj3vlk7._.js");
      case "server/chunks/ssr/[root-of-the-server]__16_oo8e9zg_-8._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/[root-of-the-server]__16_oo8e9zg_-8._.js");
      case "server/chunks/ssr/_next-internal_server_app__global-error_page_actions_mjs_1ctekssbjfw_g._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/_next-internal_server_app__global-error_page_actions_mjs_1ctekssbjfw_g._.js");
      case "server/chunks/ssr/node_modules_0gxlxpuufujz9._.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_0gxlxpuufujz9._.js");
      case "server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_13q04th-918ib.js": return require("C:/Users/Fernanda/tueste-norte-club/.open-next/server-functions/default/.next/server/chunks/ssr/node_modules_next_dist_esm_build_templates_app-page_13q04th-918ib.js");
      default:
        throw new Error(`Not found ${chunkPath}`);
    }
  }


  async function loadWasmChunk(chunkPath) {
    switch (chunkPath) {

      default:
        throw new Error(`Unknown wasm chunk: ${chunkPath}`);
    }
  }
