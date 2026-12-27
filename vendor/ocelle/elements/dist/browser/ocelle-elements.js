/*! @ocelle/elements, Apache-2.0. Includes Lit (lit, lit-html, lit-element, @lit/reactive-element), Copyright Google LLC, BSD-3-Clause. Full notices: THIRD_PARTY_NOTICES in the @ocelle/elements package. */
// ../../node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/css-tag.js
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, _ = g ? g.emptyScript : "", v = h.reactiveElementPolyfillSupport, y = (e, t) => e, b = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? _ : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, x = (e, t) => !l(e, t), S = {
	attribute: !0,
	type: String,
	converter: b,
	reflect: !1,
	useDefault: !1,
	hasChanged: x
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var C = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = S) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? S;
	}
	static _$Ei() {
		if (this.hasOwnProperty(y("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(y("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(y("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? b : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? b : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? x)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[y("elementProperties")] = /* @__PURE__ */ new Map(), C[y("finalized")] = /* @__PURE__ */ new Map(), v?.({ ReactiveElement: C }), (h.reactiveElementVersions ??= []).push("2.1.2");
// ../../node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var w = globalThis, ee = (e) => e, T = w.trustedTypes, te = T ? T.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ne = "$lit$", E = `lit$${Math.random().toFixed(9).slice(2)}$`, re = "?" + E, ie = `<${re}>`, ae = document, oe = () => ae.createComment(""), se = (e) => e === null || typeof e != "object" && typeof e != "function", ce = Array.isArray, le = (e) => ce(e) || typeof e?.[Symbol.iterator] == "function", ue = "[ 	\n\f\r]", de = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, fe = /-->/g, pe = />/g, me = RegExp(`>|${ue}(?:([^\\s"'>=/]+)(${ue}*=${ue}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), he = /'/g, ge = /"/g, _e = /^(?:script|style|textarea|title)$/i, ve = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), D = ve(1), O = ve(2), k = Symbol.for("lit-noChange"), A = Symbol.for("lit-nothing"), ye = /* @__PURE__ */ new WeakMap(), be = ae.createTreeWalker(ae, 129);
function xe(e, t) {
	if (!ce(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return te === void 0 ? t : te.createHTML(t);
}
var Se = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = de;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === de ? c[1] === "!--" ? o = fe : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = me) : (_e.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = me) : o = pe : o === me ? c[0] === ">" ? (o = i ?? de, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? me : c[3] === "\"" ? ge : he) : o === ge || o === he ? o = me : o === fe || o === pe ? o = de : (o = me, i = void 0);
		let d = o === me && e[t + 1].startsWith("/>") ? " " : "";
		a += o === de ? n + ie : l >= 0 ? (r.push(s), n.slice(0, l) + ne + n.slice(l) + E + d) : n + E + (l === -2 ? t : d);
	}
	return [xe(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Ce = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Se(t, n);
		if (this.el = e.createElement(l, r), be.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = be.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ne)) {
					let t = u[o++], n = i.getAttribute(e).split(E), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Oe : r[1] === "?" ? ke : r[1] === "@" ? Ae : De
					}), i.removeAttribute(e);
				} else e.startsWith(E) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (_e.test(i.tagName)) {
					let e = i.textContent.split(E), t = e.length - 1;
					if (t > 0) {
						i.textContent = T ? T.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], oe()), be.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], oe());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === re) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(E, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += E.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = ae.createElement("template");
		return n.innerHTML = e, n;
	}
};
function we(e, t, n = e, r) {
	if (t === k) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = se(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = we(e, i._$AS(e, t.values), i, r)), t;
}
var Te = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? ae).importNode(t, !0);
		be.currentNode = r;
		let i = be.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Ee(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new je(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = be.nextNode(), a++);
		}
		return be.currentNode = ae, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Ee = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = we(this, e, t), se(e) ? e === A || e == null || e === "" ? (this._$AH !== A && this._$AR(), this._$AH = A) : e !== this._$AH && e !== k && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? le(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== A && se(this._$AH) ? this._$AA.nextSibling.data = e : this.T(ae.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Ce.createElement(xe(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Te(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ye.get(e.strings);
		return t === void 0 && ye.set(e.strings, t = new Ce(e)), t;
	}
	k(t) {
		ce(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(oe()), this.O(oe()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = ee(e).nextSibling;
			ee(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, De = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = A, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = A;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = we(this, e, t, 0), a = !se(e) || e !== this._$AH && e !== k, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = we(this, r[n + o], t, o), s === k && (s = this._$AH[o]), a ||= !se(s) || s !== this._$AH[o], s === A ? e = A : e !== A && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Oe = class extends De {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === A ? void 0 : e;
	}
}, ke = class extends De {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== A);
	}
}, Ae = class extends De {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = we(this, e, t, 0) ?? A) === k) return;
		let n = this._$AH, r = e === A && n !== A || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== A && (n === A || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, je = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		we(this, e);
	}
}, Me = {
	M: ne,
	P: E,
	A: re,
	C: 1,
	L: Se,
	R: Te,
	D: le,
	V: we,
	I: Ee,
	H: De,
	N: ke,
	U: Ae,
	B: Oe,
	F: je
}, Ne = w.litHtmlPolyfillSupport;
Ne?.(Ce, Ee), (w.litHtmlVersions ??= []).push("3.3.3");
var Pe = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Ee(t.insertBefore(oe(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Fe = globalThis, j = class extends C {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Pe(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return k;
	}
};
j._$litElement$ = !0, j.finalized = !0, Fe.litElementHydrateSupport?.({ LitElement: j });
var Ie = Fe.litElementPolyfillSupport;
Ie?.({ LitElement: j }), (Fe.litElementVersions ??= []).push("4.2.2");
// src/control.ts
function M(e, t) {
	if (e == null || e.trim() === "") return;
	let n;
	try {
		n = new URL(e, t);
	} catch {
		return;
	}
	return n.protocol === "javascript:" ? void 0 : e;
}
function Le(e, t) {
	return e ? "disabled" : t ? "unavailable" : "available";
}
function N(e) {
	return `data-ocelle-moved-${e}`;
}
var Re = class {
	#e;
	#t;
	#n;
	#r = /* @__PURE__ */ new Map();
	#i = !1;
	constructor(e, t, n) {
		this.#e = e, this.#t = t, this.#n = n;
	}
	static observed(e) {
		return [...e, ...e.map(N)];
	}
	handle(e, t) {
		if (this.#t.includes(e)) {
			t !== null && this.#a(e, t);
			return;
		}
		let n = this.#t.find((t) => N(t) === e), r = n === void 0 ? void 0 : this.#r.get(n);
		r !== void 0 && t !== r && this.#e.setAttribute(e, r);
	}
	connected() {
		if (!this.#i) {
			this.#i = !0;
			for (let e of this.#t) {
				let t = this.#e.getAttribute(N(e));
				t !== null && !this.#r.has(e) && this.#r.set(e, t);
			}
		}
	}
	capture() {
		for (let e of this.#t) this.handle(e, this.#e.getAttribute(e));
		for (let e of this.#t) {
			let t = this.#e.getAttribute(N(e));
			t !== null && !this.#r.has(e) && (this.#r.set(e, t), this.#n(e));
		}
	}
	release() {
		let e = [...this.#r];
		this.#r.clear();
		for (let [t, n] of e) this.#e.setAttribute(t, n), this.#e.removeAttribute(N(t)), this.#n(t);
	}
	adoptMirrors() {
		for (let e of this.#t) {
			let t = this.#e.getAttribute(N(e));
			t !== null && (this.#e.hasAttribute(e) || this.#e.setAttribute(e, t), this.#e.removeAttribute(N(e)));
		}
	}
	get(e) {
		return this.#r.get(e);
	}
	#a(e, t) {
		t.trim() === "" ? (this.#r.delete(e), this.#e.removeAttribute(N(e))) : (this.#r.set(e, t), this.#e.setAttribute(N(e), t)), this.#e.removeAttribute(e), this.#n(e);
	}
};
function ze(e, t) {
	if (t === void 0 || !e.isConnected) return [];
	let n = e.getRootNode();
	return t.split(/\s/).flatMap((e) => {
		let t = n.getElementById(e);
		return t === null ? [] : [t];
	});
}
function Be(e, t, n, r = () => !0) {
	let i = (e) => {
		if (!r()) return;
		let i = t();
		i !== null && n() && e.composedPath().includes(i) || (e.preventDefault(), e.stopImmediatePropagation());
	};
	e.addEventListener("click", i), e.addEventListener("auxclick", i);
}
var Ve = o`
  .control:focus-visible {
    outline-style: solid;
    outline-width: var(--ocelle-focus-width);
    outline-color: var(--ocelle-color-focus);
    outline-offset: var(--ocelle-focus-offset);
  }

  a.control {
    text-decoration-line: none;
  }

  @media (forced-colors: active) {
    .control {
      color: ButtonText;
      border-color: ButtonText;
    }

    a.control {
      color: LinkText;
      border-color: LinkText;
      background-color: Canvas;
    }

    .control:hover,
    .control:active {
      border-color: Highlight;
    }

    .control:focus-visible {
      outline-color: Highlight;
    }

    .control:disabled {
      color: GrayText;
      border-color: GrayText;
    }
  }
`, He = !1;
function P(e, t) {
	if (customElements.get(e) === void 0) {
		He = !0;
		try {
			customElements.define(e, t);
		} finally {
			He = !1;
		}
	}
}
function Ue() {
	return He;
}
// src/icon-slot.ts
var We = o`
  .icon-row {
    display: inline-flex;
    align-items: flex-start;
    padding-block: calc((var(--ocelle-icon-size) - 1lh) / 2);
  }

  .icon-row:not(.bare) > .label {
    align-self: baseline;
  }

  .icon-slot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    block-size: 1lh;
  }

  .icon-slot[hidden] {
    display: none;
  }

  slot[name="icon"]::slotted(*),
  slot[name="trailing"]::slotted(*) {
    --ocelle-icon-size: inherit !important;
    inline-size: var(--ocelle-icon-size) !important;
    block-size: var(--ocelle-icon-size) !important;
    max-inline-size: none !important;
    flex: none !important;
    color: inherit;
  }

  slot[name="icon"]::slotted(*) {
    margin-inline-end: var(--ocelle-space-2) !important;
  }

  slot[name="trailing"]::slotted(*) {
    margin-inline-start: var(--ocelle-space-2) !important;
  }
`, Ge = [
	"aria-label",
	"aria-labelledby",
	"aria-describedby",
	"title"
], Ke = ["aria-labelledby", "aria-describedby"];
function qe(e) {
	return e.textContent.trim() !== "";
}
var Je = [
	"hidden",
	"aria-hidden",
	"class",
	"style",
	"aria-label",
	"aria-labelledby",
	"alt",
	"title"
];
function Ye(e) {
	let { display: t, visibility: n } = getComputedStyle(e);
	return e.ariaHidden === "true" || t === "none" || n !== "visible";
}
function Xe(e, t, n) {
	return e instanceof Text ? e.data.trim() !== "" : e instanceof Element && (t === "hidden-reference" || !Ye(e)) && Qe(e, t, n);
}
function Ze(e, t) {
	let { content: n, display: r, visibility: i } = getComputedStyle(e, t);
	if (r === "none" || i !== "visible") return !1;
	let a = Array.from(n.matchAll(/url\("(?:\\.|[^"\\])*"\)|"((?:\\.|[^"\\])*)"|(\/)/g)), o = a.findIndex(([, , e]) => e === "/");
	return a.slice(o + 1).some(([, e]) => !!e?.trim());
}
function Qe(e, t, n) {
	if (n !== void 0) {
		let t = ze(e, e.getAttribute("aria-labelledby") ?? void 0);
		for (let e of t) n.add(e);
		if (t.some($e)) return !0;
	}
	let r = e instanceof HTMLImageElement ? e.getAttribute("alt") ?? e.title : t === "title" ? "" : e.getAttribute("title"), i = t === "title" ? r : r?.trim();
	return !!e.ariaLabel?.trim() || !!i || Array.from(e.childNodes).some((e) => Xe(e, t, n)) || t !== "hidden-reference" && (Ze(e, "::before") || Ze(e, "::after"));
}
function $e(e) {
	return Qe(e, Ye(e) ? "hidden-reference" : "reference");
}
var et = /* @__PURE__ */ new WeakMap();
function tt(e, t, n) {
	n.some((e) => e.attributeName === "aria-hidden") && (t.authored = e.getAttribute("aria-hidden"));
}
function nt(e, t) {
	e.getAttribute("aria-hidden") !== t && (t === null ? e.removeAttribute("aria-hidden") : e.setAttribute("aria-hidden", t));
}
function rt(e, t) {
	nt(e, e.matches("svg, img, ocelle-icon, [aria-label], [aria-labelledby], [title]") ? "true" : t.authored), t.observer.takeRecords();
}
function it(e, t) {
	let n = et.get(e);
	if (n !== void 0) {
		n.owner = t;
		return;
	}
	let r = {
		owner: t,
		authored: e.getAttribute("aria-hidden"),
		observer: new MutationObserver((t) => {
			tt(e, r, t), rt(e, r);
		})
	};
	et.set(e, r), r.observer.observe(e, { attributeFilter: [
		"aria-hidden",
		"aria-label",
		"aria-labelledby",
		"title"
	] }), rt(e, r);
}
function at(e, t) {
	let n = et.get(e);
	n?.owner === t && (tt(e, n, n.observer.takeRecords()), n.observer.disconnect(), nt(e, n.authored), et.delete(e));
}
P("ocelle-action-row", class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		delegatesFocus: !0
	};
	static properties = {
		rowId: {
			type: String,
			reflect: !0,
			attribute: "row-id"
		},
		label: { type: String },
		layout: {
			type: String,
			reflect: !0
		},
		presentation: {
			type: String,
			reflect: !0
		},
		ground: {
			type: String,
			reflect: !0
		},
		href: {
			type: String,
			reflect: !0
		},
		target: {
			type: String,
			reflect: !0
		},
		rel: {
			type: String,
			reflect: !0
		},
		current: {
			type: String,
			reflect: !0
		},
		unreadLabel: {
			type: String,
			reflect: !0,
			attribute: "unread-label"
		},
		unavailable: {
			type: Boolean,
			reflect: !0
		},
		busy: {
			type: Boolean,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, ...Re.observed(Ge)];
	}
	static styles = [
		Ve,
		We,
		o`
      :host {
        display: grid;
        min-inline-size: min-content;
      }

      :host([hidden]) {
        display: none;
      }

      .layout {
        position: relative;
        z-index: 0;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-1) var(--ocelle-space-2);
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-min);
        padding-block: var(--ocelle-space-2);
        padding-inline: calc(var(--ocelle-space-3) + var(--ocelle-border-width));
        font: inherit;
        font-size: var(--ocelle-font-size-md);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([presentation="flush"]) .layout {
        padding-block: var(--ocelle-space-1);
        padding-inline: var(--ocelle-space-3);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
      }

      .lead,
      .end {
        display: flex;
        align-items: flex-start;
        pointer-events: none;
      }

      .lead {
        flex: 1 1 auto;
        min-inline-size: min-content;
      }

      .end {
        flex: 0 0 auto;
      }

      .control {
        display: flex;
        flex: 0 1 auto;
        align-items: flex-start;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border-style: none;
        background: none;
        font: inherit;
        text-align: start;
        cursor: pointer;
        pointer-events: auto;
      }

      :host .control:focus-visible {
        outline-style: none;
      }

      .hit {
        position: absolute;
        inset: 0;
        z-index: 0;
        box-sizing: border-box;
        border-style: solid;
        border-width: var(--ocelle-border-width);
        border-radius: var(--ocelle-radius-row);
      }

      :host([presentation="flush"]) .hit:where(:not(.record .hit)) {
        border-style: none;
      }

      .control:focus-visible .hit {
        outline-style: solid;
        outline-width: var(--ocelle-focus-width);
        outline-color: var(--ocelle-color-focus);
        outline-offset: var(--ocelle-focus-offset-inset);
      }

      .title,
      .description {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .control > .icon-slot,
      .title,
      .description,
      .tags,
      .trailing {
        position: relative;
        z-index: 1;
      }

      .description,
      .tags,
      .trailing {
        pointer-events: none;
      }

      .description {
        margin-inline-start: var(--ocelle-space-2);
      }

      .tags {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-1);
      }

      .tags ::slotted(*) {
        max-inline-size: 100%;
        overflow-wrap: anywhere;
      }

      .end[hidden],
      .description[hidden],
      .tags[hidden] {
        display: none;
      }

      :host([layout="card"]) .layout {
        display: grid;
        grid-template-areas: "title trailing";
        grid-template-columns: [full-start] 1fr auto [full-end];
        align-content: start;
        align-items: start;
        gap: var(--ocelle-space-1) 0;
      }

      :host([layout="card"]) .lead,
      :host([layout="card"]) .end {
        display: contents;
      }

      :host([layout="card"]) .control {
        grid-area: title;
      }

      :host([layout="card"]) .trailing {
        grid-area: trailing;
      }

      :host([layout="card"]) .description,
      :host([layout="card"]) .tags {
        grid-column: full;
        margin-inline-start: 0;
      }

      .record {
        min-inline-size: var(--ocelle-target-min);
        padding-inline-start: calc(var(--ocelle-space-6) + var(--ocelle-space-1));
      }

      .record .lead {
        flex: 1 1 min-content;
        flex-wrap: wrap;
        gap: var(--ocelle-space-1) var(--ocelle-space-2);
        min-inline-size: 0;
        align-items: baseline;
      }

      .record .description {
        margin-inline-start: 0;
      }

      .record .end {
        flex: 0 1 auto;
        flex-wrap: wrap;
        gap: var(--ocelle-space-1);
        min-inline-size: 0;
        max-inline-size: 100%;
        margin-inline-start: auto;
        align-items: baseline;
        justify-content: end;
      }

      .record .end-text {
        position: relative;
        z-index: 1;
        min-inline-size: 0;
        overflow-wrap: anywhere;
        text-align: end;
      }

      .record .control:is([aria-current="page"], [aria-current="true"]) .title {
        font-weight: var(--ocelle-font-weight-strong);
      }

      .record .hit {
        border-style: none;
        border-block-end-style: solid;
        border-radius: 0;
      }

      .unread-mark {
        position: absolute;
        inset-block-start: var(--ocelle-space-4);
        inset-inline-start: var(--ocelle-space-4);
        inline-size: var(--ocelle-space-2);
        block-size: var(--ocelle-space-2);
        border-radius: var(--ocelle-radius-2);
        background-color: var(--ocelle-color-current);
      }

      .bar {
        position: absolute;
        inset-block: 0;
        inset-inline-start: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset) - var(--ocelle-border-width));
        inline-size: var(--ocelle-bar-width);
      }

      :host([presentation="flush"]) .bar {
        inset-inline-start: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset));
      }

      @media not (forced-colors: active) {
        :host .hit {
          background-color: var(--ocelle-color-sheet);
          border-color: var(--ocelle-color-control-border);
        }

        :host .control,
        :host .trailing {
          color: var(--ocelle-color-ink);
        }

        :host .description,
        :host .tags,
        :host .end-text {
          color: var(--ocelle-color-ink-soft);
        }

        :host(:where([ground="accent-low"], [ground="inset"], [ground="hover-bg"], [ground="state"])) .hit {
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:where([ground="chrome"])) .hit {
          background-color: transparent;
          border-color: var(--ocelle-color-chrome-muted);
        }

        :host(:where([ground="chrome"])) .control,
        :host(:where([ground="chrome"])) .trailing {
          color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([ground="chrome"])) .description,
        :host(:where([ground="chrome"])) .tags,
        :host(:where([ground="chrome"])) .end-text {
          color: var(--ocelle-color-chrome-muted);
        }

        :host(:where(:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-hover-bg);
          border-color: var(--ocelle-color-hover-border);
        }

        :host(:where([ground="chrome"]:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-chrome-hover);
          border-color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([presentation="flush"])) .hit {
          background-color: transparent;
        }

        :host(:where([presentation="flush"]:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-hover-bg);
        }

        :host(:where([presentation="flush"][ground="chrome"]:not([unavailable]))) .control:where(:hover) .hit {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host(:where([current="page"], [current="true"])) .control:where(:not(.record [href])) .hit {
          background-color: var(--ocelle-color-accent-low);
        }

        :host(:where([current="page"][ground="chrome"], [current="true"][ground="chrome"])) .control:where(:not(.record [href])) .hit {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host .bar {
          background-color: var(--ocelle-color-current);
        }

        :host(:where([unavailable])) .control,
        :host(:where([unavailable])) .description,
        :host(:where([unavailable])) .tags,
        :host(:where([unavailable])) .trailing,
        :host(:where([unavailable])) .end-text {
          color: var(--ocelle-color-disabled-ink);
        }

        :host(:where([unavailable])) .bar,
        :host(:where([unavailable])) .unread-mark {
          background-color: var(--ocelle-color-disabled-ink);
        }
      }

      @media (forced-colors: active) {
        .control,
        .description,
        .tags,
        .trailing {
          color: ButtonText;
        }

        .hit {
          background-color: Canvas;
          border-color: ButtonText;
        }

        .layout.link .control,
        .layout.link .description,
        .layout.link .tags,
        .layout.link .trailing,
        .layout.link .end-text {
          color: LinkText;
        }

        .layout.link .hit {
          border-color: LinkText;
        }

        :host(:where(:not([unavailable]))) .control:where(:hover, :active) .hit {
          border-color: Highlight;
        }

        .control:focus-visible .hit {
          outline-color: Highlight;
        }

        :host([presentation="flush"]:where(:not([unavailable]))) .control:where(:hover, :active) .hit:where(:not(.record .hit)) {
          outline-style: dashed;
          outline-width: var(--ocelle-focus-width);
          outline-color: Highlight;
          outline-offset: var(--ocelle-focus-offset-inset);
        }

        :host([presentation="flush"]) .control:focus-visible .hit {
          outline-style: solid;
        }

        .record .control[href]:where(:hover, :active) .hit::before {
          position: absolute;
          inset: calc(var(--ocelle-focus-width) + 2 * var(--ocelle-focus-offset));
          border-style: dashed;
          border-width: var(--ocelle-border-width);
          border-color: Highlight;
          forced-color-adjust: none;
          content: "";
          pointer-events: none;
        }

        .bar,
        .unread-mark {
          forced-color-adjust: none;
          background-color: Highlight;
        }

        :host([unavailable]) .control,
        :host([unavailable]) .description,
        :host([unavailable]) .tags,
        :host([unavailable]) .trailing,
        :host([unavailable]) .end-text {
          color: GrayText;
        }

        :host([unavailable]) .hit {
          border-color: GrayText;
        }

        :host([unavailable]) .bar,
        :host([unavailable]) .unread-mark {
          background-color: GrayText;
        }
      }
    `
	];
	#e = new Re(this, Ge, () => {
		this.#c(), this.requestUpdate();
	});
	#t = {
		"aria-labelledby": [],
		"aria-describedby": []
	};
	#n = {
		icon: !1,
		trailing: !1,
		description: [],
		tags: []
	};
	#r = [];
	#i = Symbol();
	#a = /* @__PURE__ */ new Set();
	#o = new MutationObserver(() => {
		this.#u();
	});
	#s = new MutationObserver(() => {
		this.requestUpdate();
	});
	constructor() {
		super(), this.unavailable = !1, this.busy = !1, Be(this, () => this.#f(), () => !this.unavailable), this.#o.observe(this, {
			characterData: !0,
			childList: !0,
			subtree: !0,
			attributeFilter: Je
		});
	}
	attributeChangedCallback(e, t, n) {
		this.#e.handle(e, n), super.attributeChangedCallback(e, t, n);
	}
	connectedCallback() {
		this.#e.connected(), this.#c(), super.connectedCallback(), this.#u();
	}
	disconnectedCallback() {
		this.#s.disconnect(), this.#d([]), super.disconnectedCallback();
	}
	#c() {
		for (let e of Ke) this.#t[e] = ze(this, this.#e.get(e));
	}
	#l(e) {
		if (this.#s.disconnect(), this.isConnected) for (let t of e) this.#s.observe(t, {
			characterData: !0,
			childList: !0,
			subtree: !0,
			attributeFilter: Je
		});
	}
	#u() {
		let e = (e) => this.renderRoot.querySelector(`slot[name="${e}"]`)?.assignedElements({ flatten: !0 }) ?? [], t = e("icon");
		this.#n = {
			icon: t.length > 0,
			trailing: e("trailing").length > 0,
			description: e("description").filter(qe),
			tags: e("tags").filter(qe)
		}, this.#r = e("trailing-text").filter(qe), this.#d(this.isConnected ? t : []), this.requestUpdate();
	}
	#d(e) {
		let t = new Set(e);
		for (let e of this.#a) t.has(e) || at(e, this.#i);
		for (let e of t) it(e, this.#i);
		this.#a = t;
	}
	#f() {
		return this.renderRoot.querySelector(".control");
	}
	click() {
		this.#f()?.click();
	}
	#p(e) {
		this.unavailable || M(this.href, document.baseURI) !== void 0 && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) || this.dispatchEvent(new CustomEvent("ocelle-action-row-activate", {
			bubbles: !0,
			composed: !0,
			cancelable: !0,
			detail: { rowId: this.rowId ?? "" }
		})) || e.preventDefault();
	}
	#m() {
		return this.current === "page" || this.current === "true" ? this.current : void 0;
	}
	#h() {
		if (this.#t["aria-labelledby"].length > 0) return;
		let e = this.label?.trim() ?? "";
		return this.#e.get("aria-label") ?? (e === "" ? void 0 : e);
	}
	#g(e) {
		return this.layout === "record" && e !== void 0;
	}
	#_(e, t) {
		return this.#h() !== void 0 || e.some($e) ? !0 : !!Array.from(this.renderRoot.querySelectorAll(".title slot")).flatMap((e) => e.assignedNodes({ flatten: !0 })).find((e) => Xe(e, "title", t));
	}
	render() {
		let e = this.#n, t = e.description.length > 0, n = e.tags.length > 0, r = M(this.href, document.baseURI), i = this.#g(r), a = i && this.#r.length > 0, o = i ? this.unreadLabel?.trim() : void 0, s = o ? D`<span class="unread-mark" aria-hidden="true"></span>` : A, c = this.#m(), l = D`<span class="hit">${c === void 0 ? A : D`<span class="bar"></span>`}${s}</span><span class="icon-slot" aria-hidden="true" ?hidden=${!e.icon}><slot name="icon" @slotchange=${this.#u}></slot></span><span part="title" class="title"><slot @slotchange=${this.#u}></slot></span>`, u = this.busy ? "true" : A, d = this.#h() ?? A, f = this.#e.get("title") ?? A, p = Le(!1, this.unavailable) === "available", m = p ? A : "true", h = this.rel ?? (this.target === "_blank" ? "noopener" : void 0), g = i ? D`<span class="end-text" aria-hidden="true" aria-disabled=${m} ?hidden=${!a}><slot name="trailing-text" @slotchange=${this.#u}></slot></span>` : A, _ = o ? D`<span class="title-description" hidden>${f}</span><span class="unread-description" hidden>${o}</span>` : A, v = r === void 0 ? D`<button part="control" class="control" type="button" aria-disabled=${m} aria-busy=${u} aria-current=${c ?? A} aria-label=${d} title=${f} @click=${this.#p}>${l}</button>` : D`<a part="control" class="control" href=${p ? r : A} target=${p ? this.target ?? A : A} rel=${p ? h ?? A : A} role=${p ? A : "link"} tabindex=${p ? A : "0"} aria-disabled=${m} aria-busy=${u} aria-current=${c ?? A} aria-label=${d} title=${f} @click=${this.#p}>${l}</a>`;
		return D`<div class=${i ? "layout link record" : r === void 0 ? "layout" : "layout link"}
      ><span class="lead"
        >${v}<span part="description" class="description" aria-hidden="true" aria-disabled=${m} ?hidden=${!t}><slot name="description" @slotchange=${this.#u}></slot></span></span
      ><span class="end" ?hidden=${!n && !e.trailing && !a}
        ><span part="tags" class="tags" aria-hidden="true" aria-disabled=${m} ?hidden=${!n}><slot name="tags" @slotchange=${this.#u}></slot></span
        >${g}<span class="icon-slot trailing" aria-hidden="true" aria-disabled=${m} ?hidden=${!e.trailing}><slot name="trailing" @slotchange=${this.#u}></slot></span></span
      >${_}</div>`;
	}
	updated() {
		let e = this.#f();
		if (e === null) return;
		let t = this.#t["aria-labelledby"], n = new Set(t);
		e.ariaLabelledByElements = t.length === 0 ? null : t;
		let r = this.#g(M(this.href, document.baseURI)), i = this.#e.get("aria-describedby") === void 0 ? [
			...this.#n.description,
			...this.#n.tags,
			...r ? this.#r : []
		] : [...this.#t["aria-describedby"]], a = this.renderRoot.querySelector(".unread-description");
		if (a !== null) {
			let e = this.renderRoot.querySelector(".title-description");
			i.length === 0 && e !== null && e.textContent !== "" && this.#_(t, n) && i.push(e), i.push(a);
		}
		e.ariaDescribedByElements = i.length === 0 ? null : i, this.#l(n);
	}
});
// src/anchored-popover-placement.ts
function ot(e, t, n) {
	return Math.max(t, Math.min(e, n));
}
function st(e, t, n) {
	let { preferred: r, rtl: i, gap: a, minimumHeight: o, preferredWidth: s } = n, c = {
		...e,
		side: "above",
		bottom: ot(t.top - a, e.top, e.bottom)
	}, l = {
		...e,
		side: "below",
		top: ot(t.bottom + a, e.top, e.bottom)
	}, u = {
		...e,
		side: "left",
		right: ot(t.left - a, e.left, e.right)
	}, d = {
		...e,
		side: "right",
		left: ot(t.right + a, e.left, e.right)
	}, f = i ? [u, d] : [d, u];
	return (r === "above" ? [
		c,
		...f,
		l
	] : [
		l,
		c,
		...f
	]).find((e) => e.side === "left" || e.side === "right" ? e.right - e.left >= s : e.bottom - e.top >= o) ?? {
		...e,
		side: "viewport"
	};
}
function ct(e, t, { width: n, height: r }, i) {
	return {
		left: ot(i ? t.right - n : t.left, e.left, e.right - n),
		top: ot(t.top, e.top, e.bottom - r)
	};
}
// src/ocelle-anchored-popover.ts
function F(e) {
	return Number.parseFloat(e) || 0;
}
function lt(e, t) {
	let { clientWidth: n, clientHeight: r } = e.document.documentElement, i = e.visualViewport, a = i?.offsetLeft ?? 0, o = i?.offsetTop ?? 0, s = i?.width ?? n, c = i?.height ?? r;
	return {
		left: Math.max(0, a) + t,
		top: Math.max(0, o) + t,
		right: Math.min(n, a + s) - t,
		bottom: Math.min(r, o + c) - t
	};
}
function ut(e) {
	if (e.assignedSlot !== null) return e.assignedSlot;
	let t = e.parentNode;
	return t instanceof ShadowRoot ? t.host : e.parentElement;
}
function dt(e, t) {
	for (let n = t; n !== null; n = ut(n)) if (n === e) return !0;
	return !1;
}
function ft(e) {
	if (!(e instanceof HTMLElement)) return !1;
	if (e instanceof HTMLDialogElement && e.open) {
		let t = e.getAttribute("closedby");
		return e.matches(":modal") || t === "closerequest" || t === "any";
	}
	return e.matches(":popover-open") && e.popover !== "manual";
}
P("ocelle-anchored-popover", class extends j {
	static properties = {
		label: { converter: (e) => e ?? "" },
		placement: {}
	};
	static styles = o`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="trigger"] {
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      min-inline-size: var(--ocelle-target-min);
      min-block-size: var(--ocelle-target-min);
      padding: var(--ocelle-space-1);
      border: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
      border-radius: var(--ocelle-radius-2);
      background-color: var(--ocelle-color-chrome);
      color: var(--ocelle-color-chrome-ink);
      font: inherit;
    }

    [part="trigger"]:enabled:hover {
      background-color: var(--ocelle-color-chrome-hover);
    }

    [part="trigger"]:enabled:active {
      border-color: var(--ocelle-color-chrome-ink);
      background-color: var(--ocelle-color-chrome-active);
    }

    [part="trigger"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    [part="surface"] {
      display: none;
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      margin: 0;
      width: max-content;
      max-inline-size: calc(100% - 2 * var(--ocelle-gutter));
      max-block-size: calc(100% - 2 * var(--ocelle-gutter));
      scroll-margin-top: var(--ocelle-gutter);
      scroll-margin-right: var(--ocelle-space-2);
      padding: var(--ocelle-space-2);
      border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
      border-radius: var(--ocelle-radius-2);
      overflow: auto;
      overscroll-behavior: contain;
      scrollbar-gutter: stable;
      background-color: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
    }

    [part="surface"]:popover-open {
      display: block;
    }

    ::slotted(:focus-visible) {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    @media (forced-colors: active) {
      [part="trigger"],
      [part="trigger"]:enabled:hover,
      [part="trigger"]:enabled:active {
        border-color: ButtonText;
        background-color: ButtonFace;
        color: ButtonText;
      }

      [part="surface"] {
        border-color: CanvasText;
        background-color: Canvas;
        color: CanvasText;
      }

      [part="trigger"]:focus-visible,
      ::slotted(:focus-visible) {
        outline-color: CanvasText;
      }
    }
  `;
	#e;
	#t;
	constructor() {
		super(), this.label = "", this.placement = "below";
	}
	close() {
		let e = this.#i;
		e !== null && this.#o(dt(e, this.#a()));
	}
	#n(e) {
		if (this.#t !== void 0) return this.#t;
		let t = new CSSStyleSheet();
		return t.replaceSync("[part=\"surface\"] {}"), this.#t = t.cssRules.item(0).style, e.adoptedStyleSheets = [...e.adoptedStyleSheets, t], this.#t;
	}
	render() {
		let e = this.label.trim();
		return D`
      <button
        type="button"
        part="trigger"
        popovertarget="surface"
        aria-controls="surface"
        aria-expanded="false"
        aria-label=${e}
        ?disabled=${e === ""}
        @keydown=${this.#f}
      ><slot name="trigger" aria-hidden="true"></slot></button>
      <div id="surface" part="surface" popover="manual" @beforetoggle=${this.#s} @keydown=${this.#f}><slot></slot></div>
    `;
	}
	disconnectedCallback() {
		this.#c(), super.disconnectedCallback();
	}
	get #r() {
		return this.shadowRoot?.querySelector("button") ?? null;
	}
	get #i() {
		return this.shadowRoot?.querySelector("#surface") ?? null;
	}
	#a() {
		let e = this.getRootNode(), t = (e instanceof ShadowRoot ? e.activeElement : null) ?? this.ownerDocument.activeElement;
		for (; t?.shadowRoot?.activeElement != null;) t = t.shadowRoot.activeElement;
		return t;
	}
	#o(e) {
		let t = this.#i;
		if (t === null || !t.matches(":popover-open") || !t.isConnected) return;
		t.hidePopover();
		let n = this.#r;
		e && n !== null && !n.disabled && n.focus({ preventScroll: !0 });
	}
	#s(e) {
		if (e.newState !== "open") {
			this.#c();
			return;
		}
		if (e.defaultPrevented) return;
		let { defaultView: t } = this.ownerDocument, n = this.shadowRoot;
		if (t === null || n === null) return;
		this.#l(), this.#r?.setAttribute("aria-expanded", "true");
		let r = {
			view: t,
			geometry: this.#n(n),
			listeners: new AbortController(),
			frame: 0,
			outsidePointer: void 0
		};
		this.#e = r;
		let i = {
			capture: !0,
			signal: r.listeners.signal
		};
		this.ownerDocument.addEventListener("pointerdown", this.#g, i), this.ownerDocument.addEventListener("pointerup", this.#_, i), this.ownerDocument.addEventListener("pointercancel", this.#v, i), this.ownerDocument.addEventListener("focusin", this.#p, i), r.frame = t.requestAnimationFrame(this.#u);
	}
	#c() {
		this.#l(), this.#r?.setAttribute("aria-expanded", "false");
	}
	#l() {
		let e = this.#e;
		this.#e = void 0, e !== void 0 && (e.listeners.abort(), e.view.cancelAnimationFrame(e.frame), e.geometry.cssText = "");
	}
	#u = () => {
		let e = this.#e;
		if (e === void 0) return;
		let t = this.#i;
		if (!t?.matches(":popover-open")) {
			this.#c();
			return;
		}
		let n = this.#r;
		n === null || n.disabled || n.getClientRects().length === 0 || !this.#d(e, n, t) ? this.#o(!1) : (this.#p(), delete e.tab, this.#e === e && (e.frame = e.view.requestAnimationFrame(this.#u)));
	};
	#d(e, t, n) {
		let r = e.view.getComputedStyle(t), i = e.view.getComputedStyle(n), a = F(i.scrollMarginTop), o = F(i.scrollMarginRight), s = F(r.minInlineSize) + F(i.paddingLeft) + F(i.paddingRight) + F(i.borderLeftWidth) + F(i.borderRightWidth), c = F(r.minBlockSize) + F(i.paddingTop) + F(i.paddingBottom) + F(i.borderTopWidth) + F(i.borderBottomWidth), l = lt(e.view, a), u = l.right - l.left;
		if (u < s || l.bottom - l.top < c) return !1;
		e.maxWidth !== u && (e.geometry.setProperty("max-width", `${String(u)}px`), e.maxWidth = u);
		let d = t.getBoundingClientRect(), f = n.getBoundingClientRect().width, p = {
			preferred: this.placement,
			rtl: r.direction === "rtl",
			gap: o,
			minimumHeight: c,
			preferredWidth: f
		}, m = st(l, d, p), h = m.bottom - m.top;
		e.maxHeight !== h && (e.geometry.setProperty("max-height", `${String(h)}px`), e.maxHeight = h);
		let g = ct(m, d, n.getBoundingClientRect(), p.rtl);
		return e.left !== g.left && (e.geometry.setProperty("left", `${String(g.left)}px`), e.left = g.left), e.top !== g.top && (e.geometry.setProperty("top", `${String(g.top)}px`), e.top = g.top), !0;
	}
	#f(e) {
		let t = this.#e;
		if (t === void 0 || e.defaultPrevented || e.isComposing) return;
		let n = e.composedPath(), r = n.findIndex((t) => t === e.currentTarget);
		if (n.slice(0, r).some(ft)) return;
		if (e.key === "Tab") {
			t.tab = e;
			return;
		}
		if (e.key !== "Escape") return;
		let i = this.#a();
		i instanceof HTMLInputElement && i.type === "search" && !i.readOnly && !i.disabled && i.value !== "" || (e.preventDefault(), e.stopPropagation(), this.#o(!0));
	}
	#p = () => {
		let e = this.#e?.tab;
		if (e === void 0 || e.defaultPrevented || e.eventPhase !== Event.NONE) return;
		let t = this.#a();
		if (!dt(this, t)) {
			for (let e = t; e !== null && !dt(e, this); e = ut(e)) if (ft(e)) return;
			this.#o(!1);
		}
	};
	#m(e) {
		if (e.shadowRoot !== null) return e.shadowRoot;
		for (let t = this.getRootNode(); t instanceof ShadowRoot; t = t.host.getRootNode()) if (t.host === e) return t;
		return null;
	}
	#h(e) {
		let { clientX: t, clientY: n } = e, r = this.ownerDocument.elementFromPoint(t, n);
		for (; r !== null;) {
			let e = this.#m(r);
			if (e === null) break;
			let i = e.elementFromPoint(t, n);
			if (i === r) return !1;
			r = i;
		}
		let i = this.#r, a = this.#i;
		return r !== null && i !== null && a !== null && !dt(i, r) && !dt(a, r);
	}
	#g = (e) => {
		let t = this.#e;
		t !== void 0 && e.isPrimary && e.button === 0 && (t.outsidePointer = this.#h(e) ? e.pointerId : void 0);
	};
	#_ = (e) => {
		let t = this.#e;
		t?.outsidePointer === e.pointerId && (t.outsidePointer = void 0, e.isPrimary && e.button === 0 && this.#h(e) && this.#o(!1));
	};
	#v = (e) => {
		let t = this.#e;
		t?.outsidePointer === e.pointerId && (t.outsidePointer = void 0);
	};
});
// ../../node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directive.js
var pt = {
	ATTRIBUTE: 1,
	CHILD: 2,
	PROPERTY: 3,
	BOOLEAN_ATTRIBUTE: 4,
	EVENT: 5,
	ELEMENT: 6
}, mt = (e) => (...t) => ({
	_$litDirective$: e,
	values: t
}), ht = class {
	constructor(e) {}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AT(e, t, n) {
		this._$Ct = e, this._$AM = t, this._$Ci = n;
	}
	_$AS(e, t) {
		return this.update(e, t);
	}
	update(e, t) {
		return this.render(...t);
	}
}, I = mt(class extends ht {
	constructor(e) {
		if (super(e), e.type !== pt.ATTRIBUTE || e.name !== "class" || e.strings?.length > 2) throw Error("`classMap()` can only be used in the `class` attribute and must be the only part in the attribute.");
	}
	render(e) {
		return " " + Object.keys(e).filter((t) => e[t]).join(" ") + " ";
	}
	update(e, [t]) {
		if (this.st === void 0) {
			this.st = /* @__PURE__ */ new Set(), e.strings !== void 0 && (this.nt = new Set(e.strings.join(" ").split(/\s/).filter((e) => e !== "")));
			for (let e in t) t[e] && !this.nt?.has(e) && this.st.add(e);
			return this.render(t);
		}
		let n = e.element.classList;
		for (let e of this.st) e in t || (n.remove(e), this.st.delete(e));
		for (let e in t) {
			let r = !!t[e];
			r === this.st.has(e) || this.nt?.has(e) || (r ? (n.add(e), this.st.add(e)) : (n.remove(e), this.st.delete(e)));
		}
		return k;
	}
});
// src/focusable.ts
function gt(e) {
	return e.localName.includes("-") && e.shadowRoot === null;
}
function _t(e) {
	return gt(e) || e.localName === "iframe" || vt(e);
}
function vt(e) {
	return e instanceof HTMLMediaElement && e.hasAttribute("controls");
}
function yt(e) {
	return getComputedStyle(e).visibility === "visible" && e.checkVisibility();
}
function bt(e) {
	if (!xt(St(e))) return !1;
	let t = getComputedStyle(e);
	return t.visibility === "visible" && (e.checkVisibility() || t.display === "contents");
}
function xt(e) {
	let t = getComputedStyle(e);
	return t.display === "contents" ? xt(St(e)) : e.checkVisibility() && t.contentVisibility !== "hidden" && getComputedStyle(e, "::details-content").contentVisibility !== "hidden";
}
function St(e) {
	return e.assignedSlot ?? e.parentElement ?? e.parentNode.host;
}
function Ct(e) {
	return e.matches(":disabled") ? !1 : vt(e) ? !0 : e.localName === "a" && !e.hasAttribute("href") || e instanceof HTMLMediaElement ? e.hasAttribute("tabindex") && e.tabIndex >= 0 : e.tabIndex >= 0;
}
function wt(e) {
	if (e.hasAttribute("tabindex")) return !1;
	let t = getComputedStyle(e), n = (e) => e === "auto" || e === "scroll";
	return n(t.overflowX) && e.scrollWidth > e.clientWidth || n(t.overflowY) && e.scrollHeight > e.clientHeight;
}
function Tt(e) {
	if (e instanceof HTMLSlotElement) {
		let t = e.assignedElements();
		return t.length > 0 ? t : [...e.children];
	}
	return e.shadowRoot === null ? [...e.children] : [...e.shadowRoot.children];
}
function Et(e) {
	if (!(e instanceof HTMLDetailsElement) || e.open) return Tt(e);
	let t = getComputedStyle(e, "::details-content").contentVisibility;
	if (t === "visible" || t === "auto") return Tt(e);
	let n = [...e.children].find((e) => e instanceof HTMLElement && e.localName === "summary");
	return n === void 0 ? [] : [n];
}
function Dt(e, t) {
	return t.name === e.name && t.form === e.form && t.getRootNode() === e.getRootNode();
}
function Ot(e) {
	let t = [], n = [], r = (e, i) => {
		if (e.hasAttribute("inert")) return !1;
		let o = e instanceof HTMLElement ? e : void 0, s = !1, c = t.length, l = i.length;
		if (o !== void 0 && gt(o)) {
			if (bt(o)) {
				let e = {
					element: o,
					kind: "opaque"
				};
				t.push(e), i.push({
					tabIndex: o.tabIndex,
					candidate: e
				});
			}
		} else if (o !== void 0 && Ct(o) && yt(o)) {
			if (o instanceof HTMLInputElement && o.type === "radio" && o.name !== "") {
				let e = n.filter((e) => Dt(o, e));
				n.push(o);
				let [r] = e;
				if (r === void 0) {
					let e = {
						element: o,
						kind: "stop"
					};
					t.push(e), i.push({
						tabIndex: o.tabIndex,
						candidate: e
					});
				} else if (o.checked) {
					let e = {
						element: o,
						kind: "stop"
					};
					t[t.findIndex((e) => e.element === r)] = e, kt(a, r, e);
				}
				s = !0;
			} else {
				let e = {
					element: o,
					kind: "stop"
				};
				t.push(e), i.push({
					tabIndex: o.tabIndex,
					candidate: e
				}), s = !0;
			}
		}
		let u = e instanceof HTMLSlotElement || e.shadowRoot !== null, d = u ? [] : i;
		u && (a.push(d), i.push({
			tabIndex: 0,
			scope: d
		}));
		let f = !1;
		for (let t of Et(e)) f = r(t, d) || f;
		if (!s && !f && o !== void 0 && !gt(o) && yt(o) && wt(o)) {
			let e = {
				element: o,
				kind: "stop"
			};
			t.splice(c, 0, e), i.splice(l, 0, {
				tabIndex: 0,
				candidate: e
			}), s = !0;
		}
		return s || f;
	}, i = [], a = [];
	for (let t of Et(e)) r(t, i);
	return {
		flat: t,
		order: At(i)
	};
}
function kt(e, t, n) {
	for (let r of e) {
		let e = r.findIndex((e) => e.candidate?.element === t);
		e >= 0 && (r[e] = {
			tabIndex: n.element.tabIndex,
			candidate: n
		});
	}
}
function At(e) {
	let t = (e) => e.tabIndex > 0 ? e.tabIndex : 2 ** 53 - 1;
	return [...e].sort((e, n) => t(e) - t(n)).flatMap((e) => e.scope === void 0 ? e.candidate === void 0 ? [] : [e.candidate] : At(e.scope));
}
function L() {
	let e = document.activeElement;
	for (; e?.shadowRoot?.activeElement != null;) e = e.shadowRoot.activeElement;
	return e === document.body ? null : e;
}
// src/naming.ts
function R(e, t) {
	if (t !== null) return t.trim() === "" ? void 0 : t;
	let n = e?.trim() ?? "";
	return n === "" ? void 0 : n;
}
function jt(e, t, n) {
	let r = n && t !== void 0;
	e.role = r ? "img" : null, e.ariaLabel = r ? t : null, e.ariaHidden = r ? null : "true";
}
var Mt = Symbol("internals"), Nt = class {
	#e;
	#t = /* @__PURE__ */ new Map();
	#n = () => {
		let e = !1;
		for (let t of this.#e.renderRoot.querySelectorAll("slot")) {
			let n = t.assignedNodes().every((e) => e.nodeType === Node.TEXT_NODE && e.data.trim() === "");
			this.#t.get(t.name) !== n && (this.#t.set(t.name, n), e = !0);
		}
		e && this.#e.requestUpdate();
	};
	#r = new MutationObserver(this.#n);
	constructor(e) {
		this.#e = e, e.addController(this);
	}
	empty(e) {
		return this.#t.get(e) ?? !0;
	}
	hostConnected() {
		this.#e.renderRoot.addEventListener("slotchange", this.#n), this.#r.observe(this.#e, {
			characterData: !0,
			childList: !0,
			subtree: !0
		});
	}
}, Pt = /* @__PURE__ */ new WeakSet();
function Ft(e, t) {
	t !== Pt.has(e) && (t ? Pt.add(e) : Pt.delete(e), e.requestUpdate());
}
var It = class extends j {
	static properties = { label: { type: String } };
	static styles = o`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      min-block-size: 100%;
      align-self: start;
    }

    :host([hidden]) {
      display: none;
    }

    .layout {
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
    }

    .head,
    .footer {
      padding: var(--ocelle-space-4);
    }

    .footer {
      margin-block-start: auto;
    }

    .sections {
      padding-inline: var(--ocelle-space-4);
    }

    .head.divided {
      border-block-end: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .sections.after-head {
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .sections.before-footer {
      border-block-end: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .empty {
      display: none;
    }

    ::slotted(:is(:not([slot]), [slot=""]):not([hidden]):not(template, script)) {
      display: block !important;
      padding: var(--ocelle-space-4) !important;
      margin-block: 0;
      margin-inline: calc(-1 * var(--ocelle-space-4)) !important;
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule) !important;
    }

    ::slotted(:nth-child(1 of :is(:not([slot]), [slot=""]):not([hidden]):not(template, script))) {
      border-block-start: none !important;
    }

    ::slotted(:nth-child(1 of [slot="head"]:not([hidden]))),
    ::slotted(:nth-child(1 of [slot="footer"]:not([hidden]))) {
      margin-block-start: 0;
    }

    ::slotted(:nth-last-child(1 of [slot="head"]:not([hidden]))),
    ::slotted(:nth-last-child(1 of [slot="footer"]:not([hidden]))) {
      margin-block-end: 0;
    }

    .compact .head,
    .compact .footer {
      display: none;
    }

    .compact .sections {
      padding-inline: 0;
      border: 0;
    }

    .compact ::slotted(:is(:not([slot]), [slot=""]):not([hidden]):not(template, script)) {
      padding: var(--ocelle-space-1) !important;
      margin-inline: 0 !important;
      border: 0 !important;
    }

    .compact ::slotted(:is(:not([slot]), [slot=""]):not([hidden]):is(h1, h2, h3, h4, h5, h6, [role="heading"], ocelle-section-header)) {
      display: none !important;
    }

    @media not (forced-colors: active) {
      :host {
        background-color: var(--ocelle-color-rail);
      }
    }
  `;
	[Mt] = this.attachInternals();
	#e = new Nt(this);
	updated() {
		let e = this[Mt];
		e.role = "navigation", e.ariaLabel = R(this.label, null) ?? null;
	}
	render() {
		let e = !this.#e.empty("head"), t = !this.#e.empty(""), n = !this.#e.empty("footer");
		return D`<div class=${I({
			layout: !0,
			compact: Pt.has(this)
		})}>
      <div class=${I({
			head: !0,
			empty: !e,
			divided: !t && n
		})}><slot name="head"></slot></div>
      <div class=${I({
			sections: !0,
			empty: !t,
			"after-head": e,
			"before-footer": n
		})}><slot></slot></div>
      <div class=${I({
			footer: !0,
			empty: !n
		})}><slot name="footer"></slot></div>
    </div>`;
	}
};
P("ocelle-context-sidebar", It);
// src/bubble.ts
var Lt = {};
// src/icon-svg.ts
function Rt(e) {
	switch (e.kind) {
		case "line": return O`<line x1=${e.x1} y1=${e.y1} x2=${e.x2} y2=${e.y2}></line>`;
		case "polyline": return O`<polyline points=${e.points}></polyline>`;
		case "path": return O`<path d=${e.d}></path>`;
		case "rect": return O`<rect x=${e.x} y=${e.y} width=${e.width} height=${e.height} rx=${e.rx}></rect>`;
		case "circle": return O`<circle cx=${e.cx} cy=${e.cy} r=${e.r}></circle>`;
	}
}
function zt(e) {
	return D`<svg
    class=${e.mirror ? "mirror" : A}
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >${e.shapes.map(Rt)}</svg>`;
}
// src/icons.ts
var Bt = {
	"chevron-start": {
		mirror: !0,
		shapes: [{
			kind: "polyline",
			points: "15 5 8 12 15 19"
		}]
	},
	"chevron-end": {
		mirror: !0,
		shapes: [{
			kind: "polyline",
			points: "9 5 16 12 9 19"
		}]
	},
	"chevron-up": {
		mirror: !1,
		shapes: [{
			kind: "polyline",
			points: "5 15 12 8 19 15"
		}]
	},
	"chevron-down": {
		mirror: !1,
		shapes: [{
			kind: "polyline",
			points: "5 9 12 16 19 9"
		}]
	},
	"arrow-start": {
		mirror: !0,
		shapes: [{
			kind: "line",
			x1: 19,
			y1: 12,
			x2: 5,
			y2: 12
		}, {
			kind: "polyline",
			points: "11 6 5 12 11 18"
		}]
	},
	"arrow-end": {
		mirror: !0,
		shapes: [{
			kind: "line",
			x1: 5,
			y1: 12,
			x2: 19,
			y2: 12
		}, {
			kind: "polyline",
			points: "13 6 19 12 13 18"
		}]
	},
	menu: {
		mirror: !1,
		shapes: [
			{
				kind: "line",
				x1: 4,
				y1: 6,
				x2: 20,
				y2: 6
			},
			{
				kind: "line",
				x1: 4,
				y1: 12,
				x2: 20,
				y2: 12
			},
			{
				kind: "line",
				x1: 4,
				y1: 18,
				x2: 20,
				y2: 18
			}
		]
	},
	close: {
		mirror: !1,
		shapes: [{
			kind: "line",
			x1: 6,
			y1: 6,
			x2: 18,
			y2: 18
		}, {
			kind: "line",
			x1: 18,
			y1: 6,
			x2: 6,
			y2: 18
		}]
	},
	folder: {
		mirror: !1,
		shapes: [{
			kind: "path",
			d: "M3 5h6l2 3h10v11H3z"
		}]
	},
	file: {
		mirror: !1,
		shapes: [{
			kind: "path",
			d: "M6 3h8l5 5v13H6z"
		}, {
			kind: "polyline",
			points: "14 3 14 8 19 8"
		}]
	},
	search: {
		mirror: !1,
		shapes: [{
			kind: "circle",
			cx: 10,
			cy: 10,
			r: 6
		}, {
			kind: "line",
			x1: 14.5,
			y1: 14.5,
			x2: 20,
			y2: 20
		}]
	},
	table: {
		mirror: !1,
		shapes: [
			{
				kind: "rect",
				x: 3,
				y: 4,
				width: 18,
				height: 16,
				rx: 1
			},
			{
				kind: "line",
				x1: 3,
				y1: 10,
				x2: 21,
				y2: 10
			},
			{
				kind: "line",
				x1: 3,
				y1: 15,
				x2: 21,
				y2: 15
			},
			{
				kind: "line",
				x1: 12,
				y1: 10,
				x2: 12,
				y2: 20
			}
		]
	},
	copy: {
		mirror: !1,
		shapes: [{
			kind: "rect",
			x: 8,
			y: 8,
			width: 12,
			height: 12,
			rx: 1
		}, {
			kind: "path",
			d: "M16 8V4H4v12h4"
		}]
	},
	inbox: {
		mirror: !1,
		shapes: [{
			kind: "path",
			d: "M3 14l3-9h12l3 9v5H3z"
		}, {
			kind: "polyline",
			points: "3 14 8 14 10 16 14 16 16 14 21 14"
		}]
	},
	history: {
		mirror: !1,
		shapes: [
			{
				kind: "path",
				d: "M4 10a8 8 0 1 1 1 7"
			},
			{
				kind: "polyline",
				points: "3 5 4 10 9 9"
			},
			{
				kind: "polyline",
				points: "12 7 12 12 16 14"
			}
		]
	},
	settings: {
		mirror: !1,
		shapes: [{
			kind: "path",
			d: "M10 3h4l1 3 3-1 2 3-2 3 2 2-1 4-4 1-1 3h-4l-1-3-3-1-2-3 2-3-2-2 2-4 3 1z"
		}, {
			kind: "circle",
			cx: 12,
			cy: 12,
			r: 3
		}]
	},
	notifications: {
		mirror: !1,
		shapes: [{
			kind: "path",
			d: "M4 17l2-3V10a6 6 0 0 1 12 0v4l2 3z"
		}, {
			kind: "path",
			d: "M10 20q2 2 4 0"
		}]
	},
	appearance: {
		mirror: !1,
		shapes: [
			{
				kind: "circle",
				cx: 12,
				cy: 12,
				r: 8
			},
			{
				kind: "line",
				x1: 12,
				y1: 4,
				x2: 12,
				y2: 20
			},
			{
				kind: "line",
				x1: 15,
				y1: 7,
				x2: 15,
				y2: 17
			},
			{
				kind: "line",
				x1: 18,
				y1: 10,
				x2: 18,
				y2: 14
			}
		]
	}
}, Vt = new Map(Object.entries(Bt));
function Ht(e) {
	return e == null ? void 0 : Vt.get(e);
}
P("ocelle-icon", class extends j {
	static properties = {
		name: {
			type: String,
			reflect: !0
		},
		label: { type: String }
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: inline-block;
      inline-size: var(--ocelle-icon-size);
      block-size: var(--ocelle-icon-size);
      vertical-align: middle;
      flex: none;
    }

    :host([hidden]) {
      display: none;
    }

    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    :host(:dir(rtl)) .mirror {
      scale: -1 1;
    }
  `;
	#e = this.attachInternals();
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	updated() {
		jt(this.#e, R(this.label, this.getAttribute("aria-label")), Ht(this.name) !== void 0);
	}
	render() {
		let e = Ht(this.name);
		return e === void 0 ? A : zt(e);
	}
});
// src/overlay.ts
var z = [], Ut = /* @__PURE__ */ new WeakMap();
function Wt(e, t) {
	Ut.set(e, t);
}
Lt.top = () => z.at(-1);
function Gt(e, t, n, r) {
	return e.dispatchEvent(new CustomEvent(t, {
		detail: { reason: n },
		bubbles: !0,
		composed: !0,
		cancelable: r
	}));
}
function Kt(e) {
	return e.parentNode instanceof ShadowRoot ? e.parentNode.host : e.parentNode;
}
function qt(e, t) {
	for (let n = e; n !== null; n = Kt(n)) if (n === t) return !0;
	return !1;
}
function Jt(e) {
	for (let t = e; t !== null; t = Kt(t)) if (t instanceof HTMLElement && t.inert) return !0;
	return !1;
}
function Yt(e) {
	let t = [], n = (e) => {
		for (let r of e.children) t.push(r), r.shadowRoot !== null && n(r.shadowRoot), n(r);
	};
	return n(e), t;
}
function Xt(e) {
	return e.closedBy === "closerequest" || e.closedBy === "any";
}
function Zt(e) {
	let t = Number.parseFloat(e);
	return e.endsWith("ms") ? t : e.endsWith("s") ? t * 1e3 : 0;
}
function Qt(e) {
	return !(e > 0);
}
var $t = class e extends j {
	static properties = {
		open: {
			type: Boolean,
			reflect: !0
		},
		label: { type: String },
		closeLabel: {
			type: String,
			attribute: "close-label"
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="panel"] {
      box-sizing: border-box;
      flex-direction: column;
      margin: auto;
      padding: 0;
      border: var(--ocelle-border-width) solid transparent;
      max-inline-size: var(--ocelle-dialog-max-inline);
      max-block-size: var(--ocelle-dialog-max-block);
      overflow-y: auto;
      background: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-md);
      line-height: var(--ocelle-line-height-normal);
      outline: none;
    }

    [part="panel"][open] {
      display: flex;
    }

    [part="panel"]::backdrop {
      background: var(--ocelle-color-overlay);
    }

    .header {
      display: flex;
      flex: none;
      align-items: flex-start;
      gap: var(--ocelle-space-3);
      padding-block: var(--ocelle-space-4) var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-6) var(--ocelle-space-4);
    }

    [part="heading"] {
      flex: 1 1 auto;
      align-self: center;
      min-inline-size: 0;
      margin: 0;
      font-size: var(--ocelle-font-size-lg);
      font-weight: var(--ocelle-font-weight-strong);
      line-height: var(--ocelle-line-height-tight);
      overflow-wrap: anywhere;
    }

    [part="heading"][hidden] {
      display: none;
    }

    [part="close-button"] {
      display: inline-flex;
      flex: none;
      margin-inline-start: auto;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      inline-size: var(--ocelle-target-min);
      block-size: var(--ocelle-target-min);
      margin-block: 0;
      margin-inline-end: 0;
      padding: 0;
      border: 0;
      border-radius: var(--ocelle-radius-2);
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    [part="close-button"]:focus {
      outline: none;
    }

    [part="close-button"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    [part="body"] {
      box-sizing: border-box;
      flex: 0 1 auto;
      min-block-size: calc(3 * var(--ocelle-target-min));
      overflow-y: auto;
      padding-block: var(--ocelle-space-2) var(--ocelle-space-4);
      padding-inline: var(--ocelle-space-6);
    }

    [part="footer"] {
      display: flex;
      flex: none;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--ocelle-space-3);
      padding-block: var(--ocelle-space-4);
      padding-inline: var(--ocelle-space-6);
    }

    [part="footer"][hidden] {
      display: none;
    }

    .sentinel {
      display: block;
      flex: none;
      block-size: 0;
      overflow: hidden;
      outline: none;
    }

    @media not (forced-colors: active) {
      [part="panel"] {
        box-shadow: var(--ocelle-elevation-raised);
      }
    }

    @media (forced-colors: active) {
      [part="panel"] {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      [part="panel"]::backdrop {
        background: Canvas;
      }

      [part="close-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	#e = "closed";
	#t = "host";
	#n = null;
	#r = 0;
	#i;
	#a;
	#o = /* @__PURE__ */ new Set();
	#s = null;
	#c = !1;
	#l = !1;
	#u;
	constructor() {
		super(), this.open = !1, this.closeLabel = "Close";
	}
	get #d() {
		return this.renderRoot.querySelector("dialog");
	}
	get #f() {
		return this.renderRoot.querySelector("[part=\"close-button\"]");
	}
	get #p() {
		return this.renderRoot.querySelector("[part=\"body\"]");
	}
	get #m() {
		return this.renderRoot.querySelector(".sentinel");
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	connectedCallback() {
		super.connectedCallback(), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#e !== "closed" && (this.#k(), this.#E(), this.#D(), this.#n = null, this.#e = "closed", this.open = !1);
	}
	render() {
		let e = this.hasAttribute("aria-label"), t = R(this.label, this.getAttribute("aria-label"));
		return D`<dialog
      part="panel"
      aria-labelledby=${e ? A : "heading"}
      aria-label=${e && t !== void 0 ? t : A}
      @keydown=${this.#M}
      @cancel=${this.#R}
      @close=${{
			handleEvent: (e) => {
				this.#z(e);
			},
			capture: !0
		}}
      @toggle=${{
			handleEvent: (e) => {
				this.#B(e);
			},
			capture: !0
		}}
      @focusout=${this.#U}
    ><div class="header"><h2 part="heading" id="heading" ?hidden=${(this.label ?? "") === ""}>${this.label ?? ""}</h2><button part="close-button" type="button" aria-label=${this.closeLabel} @click=${this.#j}><ocelle-icon name="close"></ocelle-icon></button></div><div part="body" tabindex=${this.#c ? "0" : A}><slot @slotchange=${this.#W}></slot></div><div part="footer" ?hidden=${!this.#l}><slot name="footer" @slotchange=${this.#G}></slot></div><span class="sentinel" tabindex="-1" aria-hidden="true"></span></dialog>`;
	}
	firstUpdated() {
		let e = this.#p;
		e !== null && (this.#u = new ResizeObserver(() => {
			this.#q();
		}), this.#u.observe(e));
	}
	updated() {
		this.open && this.#e === "closed" ? this.#_() : this.open && this.#e === "closing" ? this.#v() : this.open || this.#e !== "opening" && this.#e !== "shown" || this.#w("host");
	}
	static #h() {
		let e = z.at(-1);
		for (let t of z) t.#g(t === e);
	}
	#g(e) {
		e ? document.addEventListener("keydown", this.#N) : document.removeEventListener("keydown", this.#N);
	}
	#_() {
		let t = this.#d;
		if (t === null || !this.isConnected) return;
		let n = L();
		for (let e of z) n !== null && e.#e === "closing" && qt(n, e) && (n = e.#n);
		this.#n = n, this.#o = new Set(this.#I().filter((e) => e.open)), this.#s = null, this.#E(), Lt.dismiss?.(), t.showModal(), z.push(this), e.#h(), this.#e = "opening", this.#x(), this.#A(!0, () => {
			this.#e === "opening" && (this.#e = "shown");
		});
	}
	#v() {
		this.#k(), this.#e = "shown";
	}
	#y() {
		let e = Ut.get(this);
		if (e !== void 0) {
			let t = e();
			return t === void 0 ? [] : [t];
		}
		let t = this.renderRoot.querySelector("[part=\"body\"] > slot")?.assignedElements() ?? [], n = [];
		for (let e of t) {
			for (let t of [e, ...Yt(e)]) t instanceof HTMLElement && t.hasAttribute("autofocus") && n.push(t);
			if (e.shadowRoot !== null) for (let t of Yt(e.shadowRoot)) t instanceof HTMLElement && t.hasAttribute("autofocus") && n.push(t);
		}
		let r = this.#p, i = r === null ? [] : Ot(r).flat.map((e) => e.element);
		return [...n, ...i];
	}
	#b() {
		for (let e of this.#y()) if (e.getClientRects().length > 0) return e;
		return this.#f;
	}
	#x() {
		let e = this.#f;
		this.#S([...this.#y(), ...e === null ? [] : [e]]);
	}
	#S(e) {
		for (let t of e) if (t.focus(), L() === t) return;
	}
	requestClose(e) {
		(this.#e === "opening" || this.#e === "shown") && this.#C(e);
	}
	#C(e) {
		Gt(this, `${this.eventPrefix}-close-request`, e, !0) && (this.#e === "opening" || this.#e === "shown") && this.#w(e);
	}
	#w(e) {
		this.#e = "closing", this.#t = e, this.#k(), this.open = !1, this.#A(!1, () => {
			this.open || this.#T();
		});
	}
	#T() {
		let e = L(), t = e === null || qt(e, this);
		this.#E(), this.#D(), this.#e = "closed", this.#O(t), Gt(this, `${this.eventPrefix}-close`, this.#t, !1);
	}
	#E() {
		let e = this.#d;
		e?.open === !0 && (this.#r += 1, e.close());
	}
	#D() {
		z.splice(0, z.length, ...z.filter((e) => e !== this)), this.#g(!1), e.#h();
	}
	#O(e) {
		let t = this.#n;
		if (this.#n = null, !e) return;
		if (t instanceof HTMLElement && t.isConnected && !t.matches(":disabled") && !Jt(t)) {
			t.focus();
			return;
		}
		let n = z.at(-1), r = n === void 0 ? null : n.#b();
		if (r !== null) {
			r.focus();
			return;
		}
		let i = L();
		i instanceof HTMLElement && i.blur();
	}
	keyframes(e) {
		return e ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
	}
	#k() {
		this.#i?.cancel(), this.#i = void 0, this.#a = void 0;
	}
	#A(e, t) {
		let n = this.#d, r = getComputedStyle(this), i = Zt(r.getPropertyValue("--ocelle-motion-base")), a = matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (n === null || a || Qt(i)) {
			let e = {};
			this.#a = e, this.updateComplete.then(() => {
				this.#a === e && t();
			});
			return;
		}
		let o = r.getPropertyValue("--ocelle-easing-standard") || "linear", s = n.animate(this.keyframes(e), {
			duration: i,
			easing: o
		});
		this.#i = s, s.onfinish = () => {
			this.#i = void 0, t();
		};
	}
	#j = () => {
		this.requestClose("close-button");
	};
	#M = (e) => {
		this.#P(e);
	};
	#N = (e) => {
		L() === null && this.#P(e);
	};
	#P(e) {
		e.key === "Escape" ? this.#F(e) : e.key === "Tab" && this.#H(e);
	}
	#F(e) {
		if (this.#s = null, this.#e === "closing") {
			e.preventDefault();
			return;
		}
		if (e.defaultPrevented || e.isComposing) return;
		let t = L();
		t instanceof HTMLInputElement && t.type === "search" && t.value !== "" || this.#L(!1) || (e.preventDefault(), this.#C("escape"));
	}
	#I() {
		return Yt(this).filter((e) => e instanceof HTMLDialogElement);
	}
	#L(e) {
		let t = Yt(this);
		for (let n of t) if (n instanceof HTMLElement) {
			if (n.matches(":popover-open") && n.popover !== "manual" || n instanceof HTMLDialogElement && n.matches(":modal")) return !0;
			if (!e && n instanceof HTMLDialogElement && n.open && !this.#o.has(n) && Xt(n)) return this.#s = n, !0;
		}
		return !1;
	}
	#R = (e) => {
		e.target === this.#d && e.cancelable && (e.preventDefault(), (this.#e === "opening" || this.#e === "shown") && (this.#s !== null && this.#o.add(this.#s), this.#s = null, this.#C("escape")));
	};
	#z(e) {
		let t = e.target;
		t === this.#d ? this.#r > 0 ? --this.#r : t.open || (this.#e === "opening" || this.#e === "shown" ? (this.#e = "closing", this.#t = "host", this.#k(), this.open = !1, this.#T()) : this.#e === "closing" && (this.#k(), this.#T())) : this.#o.delete(t);
	}
	#B(e) {
		let t = e.target;
		t !== this.#d && t instanceof HTMLDialogElement && e.oldState === "open" && this.#o.delete(t);
	}
	#V() {
		let e = this.#d;
		return e === null ? {
			flat: [],
			order: []
		} : Ot(e);
	}
	#H(e) {
		if (e.defaultPrevented || this.#L(!0)) return;
		let { flat: t, order: n } = this.#V(), r = n[0], i = n.at(-1);
		if (r === void 0 || i === void 0) return;
		let a = e.shiftKey, o = L();
		if (o === null) {
			e.preventDefault(), this.#S((a ? [...n].reverse() : n).map((e) => e.element));
			return;
		}
		if (_t(o)) return;
		if (a && o === r.element) {
			if (_t(i.element)) {
				this.#m?.focus();
				return;
			}
			e.preventDefault(), this.#S([...n].reverse().map((e) => e.element));
			return;
		}
		if (!a && o === i.element) {
			e.preventDefault(), this.#S(n.map((e) => e.element));
			return;
		}
		if (n.some((e) => e.element === o)) return;
		e.preventDefault();
		let s = t.map((e) => e.element), c = s.filter((e) => en(o, e)), l = s.filter((e) => !c.includes(e));
		this.#S(a ? [...l.reverse(), ...c.reverse()] : [...c, ...l]);
	}
	#U = (e) => {
		e.target instanceof Element && _t(e.target) && setTimeout(() => {
			L() === null && this.#f?.focus();
		}, 0);
	};
	#W = () => {
		this.#K();
	};
	#G = (e) => {
		this.#l = e.target.assignedNodes().length > 0, this.requestUpdate();
	};
	#K() {
		let e = this.renderRoot.querySelector("[part=\"body\"] > slot"), t = this.#u;
		if (e !== null && t !== void 0) for (let n of e.assignedElements()) t.observe(n);
	}
	#q() {
		let e = this.#p;
		e !== null && (this.#c = e.scrollHeight > e.clientHeight, this.requestUpdate());
	}
};
function en(e, t) {
	if (e === t) return !1;
	let n = (e) => {
		let t = [];
		for (let n = e; n !== null; n = tn(n)) t.unshift(n);
		return t;
	}, r = n(e), i = n(t), a = 0;
	for (; r[a] === i[a];) a += 1;
	let o = Tt(r[a - 1]);
	return o.slice(o.indexOf(r[a]) + 1).includes(i[a]);
}
function tn(e) {
	return e instanceof Element && e.assignedSlot !== null ? e.assignedSlot : e.parentNode instanceof ShadowRoot ? e.parentNode.host : e.parentNode;
}
// src/ocelle-drawer.ts
var nn = class extends $t {
	static properties = {
		side: {
			type: String,
			reflect: !0
		},
		ground: {
			type: String,
			reflect: !0
		},
		headingHidden: {
			type: Boolean,
			reflect: !0,
			attribute: "heading-hidden"
		}
	};
	static styles = [$t.styles, o`
      [part="panel"] {
        inline-size: var(--ocelle-drawer-inline);
        block-size: auto;
        max-block-size: none;
        margin-block: 0;
        margin-inline: 0 auto;
        border-start-start-radius: 0;
        border-end-start-radius: 0;
        border-start-end-radius: var(--ocelle-radius-2);
        border-end-end-radius: var(--ocelle-radius-2);
      }

      :host([side="end"]) [part="panel"] {
        margin-inline: auto 0;
        border-start-start-radius: var(--ocelle-radius-2);
        border-end-start-radius: var(--ocelle-radius-2);
        border-start-end-radius: 0;
        border-end-end-radius: 0;
      }

      [part="body"] {
        flex: 1 1 auto;
      }

      :host([heading-hidden]) [part="heading"] {
        position: absolute;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        white-space: nowrap;
        opacity: 0;
      }

      @media not (forced-colors: active) {
        :host([ground="chrome"]) [part="panel"] {
          background: var(--ocelle-color-chrome);
          color: var(--ocelle-color-chrome-ink);
        }
      }
    `];
	eventPrefix = "ocelle-drawer";
	#e = !1;
	constructor() {
		super(), this.side = "start", this.ground = "sheet", this.headingHidden = !1, this.addEventListener("pointerdown", (e) => {
			e.isPrimary && (this.#e = e.button === 0 && this.#t(e));
		}), this.addEventListener("click", (e) => {
			let t = this.#e;
			this.#e = !1, t && this.#t(e) && this.requestClose("backdrop");
		});
	}
	keyframes(e) {
		let t = { translate: (this.side === "end" ? !this.matches(":dir(rtl)") : this.matches(":dir(rtl)")) ? "100%" : "-100%" }, n = { translate: "0" };
		return e ? [t, n] : [n, t];
	}
	#t(e) {
		let t = this.renderRoot.querySelector("dialog");
		if (e.composedPath()[0] !== t) return !1;
		let n = t.getBoundingClientRect();
		return e.clientX < n.left || e.clientX >= n.right || e.clientY < n.top || e.clientY >= n.bottom;
	}
};
P("ocelle-drawer", nn);
// src/tooltip-button.ts
var rn = Symbol.for("ocelle.tooltip.button");
function an(e) {
	let t = e[rn];
	if (t !== void 0) return t;
	let n = { callbacks: /* @__PURE__ */ new Set() };
	return Object.defineProperty(e, rn, { value: n }), n;
}
function on(e) {
	return e[rn]?.capability;
}
function sn(e, t) {
	let { callbacks: n } = an(e);
	return n.add(t), () => {
		n.delete(t);
	};
}
function cn(e, t) {
	let n = an(e), r = t.control, i = e.getRootNode();
	if (n.capability !== t || n.control !== r || n.root !== i) {
		n.capability = t, n.control = r, n.root = i;
		for (let e of [...n.callbacks]) e();
	}
}
// src/tooltip-description.ts
function ln(e, t, n, r) {
	return n === r && r.parentElement === e && r.isConnected && r.getRootNode() === t && r.slot === "description" && r.textContent !== "";
}
// src/ocelle-tooltip.ts
var un = {
	top: "bottom",
	bottom: "top",
	left: "right",
	right: "left"
}, dn = "showPopover" in HTMLElement.prototype, fn = 0;
function pn(e, t) {
	for (let n = e; n !== null; n = n.parentNode instanceof ShadowRoot ? n.parentNode.host : n.parentNode) if (n === t) return !0;
	return !1;
}
function mn(e) {
	return (e.getAttribute("aria-describedby") ?? "").split(/\s/).filter((e) => e !== "");
}
function hn(e) {
	let t = on(e), n = t?.control;
	if (!(n instanceof HTMLButtonElement)) return;
	let r = n.getRootNode();
	return r instanceof ShadowRoot && r.host === e ? t : void 0;
}
function gn(e) {
	let t = Number.parseFloat(e);
	return e.endsWith("ms") ? t : e.endsWith("s") ? t * 1e3 : 0;
}
P("ocelle-tooltip", class e extends j {
	static properties = {
		text: { type: String },
		placement: {
			type: String,
			reflect: !0
		},
		disabled: {
			type: Boolean,
			reflect: !0
		},
		describes: {
			type: Boolean,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: contents;
    }

    :host([hidden]) {
      display: none;
    }

    [part="bubble"] {
      display: none;
      position: fixed;
      inset: auto;
      box-sizing: border-box;
      inline-size: max-content;
      block-size: auto;
      max-inline-size: var(--ocelle-tooltip-max-inline);
      margin: 0;
      padding: 0;
      border: 0;
      overflow: visible;
      background: transparent;
      color: inherit;
      scroll-margin: var(--ocelle-gutter);
    }

    [part="bubble"]:popover-open {
      display: block;
    }

    [part="bubble"][data-side="top"] {
      padding-bottom: var(--ocelle-space-2);
    }

    [part="bubble"][data-side="bottom"] {
      padding-top: var(--ocelle-space-2);
    }

    [part="bubble"][data-side="left"] {
      padding-right: var(--ocelle-space-2);
    }

    [part="bubble"][data-side="right"] {
      padding-left: var(--ocelle-space-2);
    }

    .box {
      box-sizing: border-box;
      padding-block: var(--ocelle-space-1);
      padding-inline: var(--ocelle-space-2);
      border: var(--ocelle-border-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      background: var(--ocelle-color-chrome);
      color: var(--ocelle-color-chrome-ink);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      font-weight: normal;
      line-height: var(--ocelle-line-height-normal);
      text-align: start;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    @media (forced-colors: active) {
      .box {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }
    }
  `;
	static #e;
	static {
		Lt.dismiss = () => {
			let t = e.#e;
			t !== void 0 && t.#S();
		};
	}
	#t;
	#n;
	#r;
	#i;
	#a = 0;
	#o;
	#s = new CSSStyleSheet();
	#c;
	#l;
	#u;
	#d = new MutationObserver(() => {
		(this.#t?.localName !== "ocelle-button" || this.#c?.parentElement !== this) && this.#D();
	});
	constructor() {
		super(), this.text = "", this.placement = "top", this.disabled = !1, this.describes = !1, this.addEventListener("pointerover", (e) => {
			this.#m(e);
		}), this.addEventListener("pointerout", (e) => {
			this.#h(e);
		}), this.addEventListener("focusin", (e) => {
			this.#g(e);
		}), this.addEventListener("focusout", () => {
			this.#_();
		});
	}
	connectedCallback() {
		super.connectedCallback(), this.#D();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#S(), this.#M(this.#t);
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return e.adoptedStyleSheets = [...e.adoptedStyleSheets, this.#s], e;
	}
	render() {
		return D`<slot @slotchange=${this.#E}></slot><slot name="description" hidden></slot><div part="bubble" popover="manual" aria-hidden="true" @beforetoggle=${this.#C}><div class="box">${this.text}</div></div>`;
	}
	updated() {
		(this.disabled || this.text === "") && this.#S(), this.#D();
	}
	get #f() {
		return this.renderRoot.querySelector("[part=\"bubble\"]");
	}
	#p(e) {
		return e instanceof Node && this.contains(e);
	}
	#m(e) {
		if (this.#p(e.relatedTarget) || e.pointerType === "touch") return;
		this.#n = !0;
		let t = gn(getComputedStyle(this.#t ?? this).getPropertyValue("--ocelle-tooltip-delay"));
		t > 0 ? this.#i = window.setTimeout(() => {
			this.#x();
		}, t) : this.#x();
	}
	#h(e) {
		this.#p(e.relatedTarget) || (this.#n = !1, window.clearTimeout(this.#i), this.#r || this.#S());
	}
	#g(e) {
		let t = e.composedPath()[0];
		this.#r = pn(t, this.#t ?? this) && t.matches(":focus-visible"), this.#r && this.#x();
	}
	#_() {
		this.#r = !1, this.#n || this.#S();
	}
	#v = (e) => {
		if (e.key !== "Escape") return;
		let t = Lt.top?.();
		(t === void 0 || pn(this, t)) && (e.preventDefault(), e.stopPropagation(), this.#S());
	};
	get #y() {
		let e = this.#t;
		if (e?.isConnected === !0) return this.renderRoot.querySelector("slot:not([name])")?.assignedElements()[0] === e ? e : void 0;
	}
	get #b() {
		let e = this.#y;
		if (e !== void 0) return (e.localName === "ocelle-button" ? on(e)?.control : e)?.matches(":disabled") === !1 ? e : void 0;
	}
	#x() {
		let t = this.#f;
		if (!dn || t === null || this.disabled || this.text === "" || e.#e === this || this.#b === void 0 || (t.showPopover(), !t.matches(":popover-open"))) return;
		let n = e.#e;
		n !== void 0 && n.#S(), e.#e = this, this.#w(), e.#e === this && window.addEventListener("keydown", this.#v, !0);
	}
	#S() {
		this.#C()?.hidePopover();
	}
	#C = () => (window.clearTimeout(this.#i), e.#e === this ? (e.#e = void 0, cancelAnimationFrame(this.#a), window.removeEventListener("keydown", this.#v, !0), this.#f) : null);
	#w = () => {
		let e = this.#b, t = this.#f;
		if (e === void 0 || t === null) {
			this.#S();
			return;
		}
		this.#a = requestAnimationFrame(this.#w);
		let n = e.getBoundingClientRect(), r = t.getBoundingClientRect(), i = document.documentElement, a = this.matches(":dir(rtl)"), o = JSON.stringify([
			n.left,
			n.top,
			n.width,
			n.height,
			r.width,
			r.height,
			i.clientWidth,
			i.clientHeight,
			this.placement,
			a
		]);
		o !== this.#o && (this.#o = o, this.#T(e, t, a));
	};
	#T(e, t, n) {
		let r = {
			bottom: "bottom",
			start: n ? "right" : "left",
			end: n ? "left" : "right"
		}[this.placement] ?? "top";
		t.dataset.side = r;
		let { width: i, height: a } = t.getBoundingClientRect(), o = e.getBoundingClientRect(), s = document.documentElement, [c, l] = [s.clientWidth, s.clientHeight], u = Number.parseFloat(getComputedStyle(t).scrollMarginTop), d = {
			top: o.top - a >= u,
			bottom: o.bottom + a <= l - u,
			left: o.left - i >= u,
			right: o.right + i <= c - u
		};
		!d[r] && d[un[r]] && (r = un[r]), t.dataset.side = r;
		let f = (e, t, n) => Math.max(u, Math.min(e, n - u - t)), p = r === "top" || r === "bottom", m = p ? f(o.left + o.width / 2 - i / 2, i, c) : r === "left" ? o.left - i : o.right, h = p ? r === "top" ? o.top - a : o.bottom : f(o.top + o.height / 2 - a / 2, a, l);
		this.#s.replaceSync(`[part="bubble"] { top: ${String(h)}px; left: ${String(m)}px; }`);
	}
	#E(e) {
		let t = e.target.assignedElements()[0];
		t === this.#t ? t?.localName === "ocelle-button" && this.#l === void 0 && this.#D() : (this.#S(), this.#t?.localName === "ocelle-button" ? this.#M(this.#t) : this.#F(this.#t), this.#t = t, this.#n = !1, this.#r = !1, this.#D());
	}
	#D() {
		let e = this.#t;
		if (!this.describes || this.text === "" || e === void 0 || !this.isConnected) {
			this.#M(e);
			return;
		}
		if (e.localName === "ocelle-button") {
			this.#O(e);
			return;
		}
		let t = this.#A(e.getRootNode()), n = mn(e);
		n.includes(t.id) || e.setAttribute("aria-describedby", [...n, t.id].join(" ")), this.#d.observe(e, {
			attributes: !0,
			attributeFilter: ["aria-describedby"]
		}), this.#j();
	}
	#O(e) {
		if (this.#y === void 0) {
			this.#M(e);
			return;
		}
		let t = this.getRootNode();
		this.#k(e);
		let n = hn(e);
		if (n === void 0) {
			this.#d.disconnect(), this.#P(), this.#N();
			return;
		}
		let r = this.#A(t);
		ln(this, t, this.#c, r) ? (this.#u?.button !== n && this.#P(), this.#u = {
			button: n,
			span: r
		}, n.describe(this, r), this.#j()) : this.#M(e);
	}
	#k(e) {
		if (this.#l !== void 0) return;
		let t = sn(e, () => {
			this.#l === t && this.#D();
		});
		this.#l = t;
	}
	#A(e) {
		let t = this.#c;
		if (t === void 0) {
			let n;
			do
				fn += 1, n = `ocelle-tooltip-desc-${String(fn)}`;
			while (e.getElementById(n) !== null);
			t = this.ownerDocument.createElement("span"), t.id = n, t.slot = "description", t.setAttribute("role", "tooltip"), t.hidden = !0, this.#c = t;
		}
		return t.textContent = this.text, t.parentElement !== this && this.append(t), t;
	}
	#j() {
		this.#d.observe(this, { childList: !0 }), this.#d.takeRecords();
	}
	#M(e) {
		this.#F(e), this.#N();
	}
	#N() {
		this.#c?.remove(), this.#c = void 0;
	}
	#P() {
		let e = this.#u;
		this.#u = void 0, e?.button.undescribe(this, e.span);
	}
	#F(e) {
		if (this.#d.disconnect(), e?.localName === "ocelle-button") {
			let e = this.#l;
			this.#l = void 0, e?.(), this.#P();
			return;
		}
		let t = this.#c?.id;
		if (e === void 0 || t === void 0) return;
		let n = mn(e).filter((e) => e !== t);
		n.length > 0 ? e.setAttribute("aria-describedby", n.join(" ")) : e.removeAttribute("aria-describedby");
	}
});
// src/ocelle-nav-item.ts
var _n = /* @__PURE__ */ new WeakMap();
function vn(e, t, n) {
	_n.set(e, {
		compact: t,
		chrome: n
	}), e.requestUpdate();
}
var yn = class extends j {
	static properties = {
		href: {},
		label: {},
		current: {},
		compact: { type: Boolean }
	};
	static styles = o`
    :host {
      display: block;
      min-inline-size: 0;
    }

    :host([hidden]),
    [part="label"][hidden] {
      display: none;
    }

    .destination {
      display: flex;
      align-items: center;
      gap: var(--ocelle-space-2);
      box-sizing: border-box;
      min-block-size: var(--ocelle-size-rail-item);
      padding-block: var(--ocelle-space-1);
      padding-inline: var(--ocelle-space-2);
      border-inline-start: var(--ocelle-focus-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
      overflow-wrap: anywhere;
    }

    .compact {
      justify-content: center;
      inline-size: var(--ocelle-size-rail-item);
      max-inline-size: 100%;
      padding-inline: var(--ocelle-space-1);
    }

    .icon {
      display: inline-flex;
      flex: none;
    }

    slot[name="icon"]::slotted(*) {
      inline-size: var(--ocelle-icon-size);
      block-size: var(--ocelle-icon-size);
      color: inherit;
    }

    [part="link"] {
      text-decoration: none;
    }

    [part="link"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media not (forced-colors: active) {
      [part="link"] {
        color: var(--ocelle-color-link);
      }

      [part="link"]:hover {
        background: var(--ocelle-color-hover-bg);
      }

      [part="link"][aria-current] {
        border-inline-start-color: var(--ocelle-color-current);
        background: var(--ocelle-color-accent-low);
      }
    }

    @media not (forced-colors: active) {
      [part="link"].on-chrome {
        color: var(--ocelle-color-chrome-ink);
      }

      [part="link"].on-chrome:hover,
      [part="link"].on-chrome[aria-current] {
        background: var(--ocelle-color-chrome-hover);
      }
    }

    @media (forced-colors: active) {
      [part="link"][aria-current] {
        border-inline-start-color: Highlight;
        font-weight: var(--ocelle-font-weight-strong);
      }

      [part="link"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	constructor() {
		super(), this.label = "", this.compact = !1;
	}
	render() {
		let e = M(this.href, this.baseURI), t = _n.get(this), n = e !== void 0 && (t?.compact ?? this.compact), r = this.current === "page" || this.current === "true" ? this.current : A, i = D`
      <span class="icon" aria-hidden="true"><slot name="icon"></slot></span>
      <span part="label" ?hidden=${n}>${this.label}</span>
    `;
		return e === void 0 ? D`<span class="destination">${i}</span>` : D`
      <ocelle-tooltip placement="bottom" exportparts="bubble" .text=${this.label} .disabled=${!n}>
        <a class=${I({
			destination: !0,
			compact: n,
			"on-chrome": t?.chrome ?? !1
		})} part="link" href=${e}
          aria-label=${this.label || A} aria-current=${r}>${i}</a>
      </ocelle-tooltip>
    `;
	}
};
P("ocelle-nav-item", yn);
// src/shell-compact-sections.ts
var bn = "data-ocelle-shell-compact-section", xn = o`
  :where([data-ocelle-shell-compact-section]):is(ul, ol),
  :where([data-ocelle-shell-compact-section]) :is(ul, ol) {
    margin-block: 0;
    padding-inline: 0;
    list-style: none;
  }

  :where([data-ocelle-shell-compact-section]):is(h1, h2, h3, h4, h5, h6, [role="heading"], ocelle-section-header),
  :where([data-ocelle-shell-compact-section]) :is(h1, h2, h3, h4, h5, h6, [role="heading"], ocelle-section-header) {
    display: none !important;
  }
`, Sn = /* @__PURE__ */ new WeakMap(), Cn = /* @__PURE__ */ new WeakMap(), wn = class {
	#e = Symbol();
	#t = /* @__PURE__ */ new Set();
	#n;
	update(e, t) {
		let n = new Set(t);
		for (let e of this.#t) n.has(e) || Cn.get(e) !== this.#e || e.removeAttribute(bn);
		for (let e of n) Cn.set(e, this.#e), e.toggleAttribute(bn, !0);
		this.#t = n;
		let r = e.getRootNode(), i = n.size > 0 && (r instanceof Document || r instanceof ShadowRoot) ? r : void 0;
		this.#n !== i && (this.#n !== void 0 && this.#i(this.#n), this.#n = i, i !== void 0 && this.#r(i));
	}
	#r(e) {
		let t = Sn.get(e) ?? 0, n = xn.styleSheet;
		t === 0 && n !== void 0 && (e.adoptedStyleSheets = [...e.adoptedStyleSheets, n]), Sn.set(e, t + 1);
	}
	#i(e) {
		let t = (Sn.get(e) ?? 1) - 1;
		if (t > 0) {
			Sn.set(e, t);
			return;
		}
		let n = xn.styleSheet;
		e.adoptedStyleSheets = e.adoptedStyleSheets.filter((e) => e !== n), Sn.delete(e);
	}
}, Tn = "40rem", En = "60rem", Dn = /^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, On = /^(?:0|([0-9]+(?:\.[0-9]+)?)(px|rem|em))$/i;
function kn(e) {
	let t = On.exec((e ?? "").replace(Dn, ""));
	if (t === null) return;
	let [, n, r] = t;
	return r === void 0 ? {
		value: 0,
		unit: "px"
	} : {
		value: Number(n),
		unit: r.toLowerCase()
	};
}
function An(e, t, n) {
	return e.unit === "rem" ? e.value * t : e.unit === "em" ? e.value * n : e.value;
}
function jn({ attribute: e, token: t, published: n, rootFontSize: r, hostFontSize: i }) {
	return An(kn(e) ?? kn(t) ?? kn(n) ?? {
		value: 0,
		unit: "px"
	}, r, i);
}
function Mn(e, t) {
	return e < t;
}
function Nn({ measured: e, collapseAt: t, inspectorAt: n, narrow: r, hasInspector: i }) {
	return r || Mn(e, t) ? "one" : !i || Mn(e, n) ? "two" : "three";
}
function Pn(e, t, n) {
	if (e === "one" && !t) return ["list"];
	let r = e === "one" ? ["detail"] : ["list", "detail"];
	return n ? [...r, "inspector"] : r;
}
// src/rosette.ts
var Fn = D`<svg viewBox="4 4 92 92" aria-hidden="true" focusable="false">
  <path class="ring" d="M84.77 40.68 A36 36 0 0 1 70.65 79.49" fill="none" stroke-width="15" stroke-linecap="round"></path>
  <path class="ring" d="M46.69 87.86 A38 38 0 0 1 17.09 69.0" fill="none" stroke-width="12" stroke-linecap="round"></path>
  <path class="ring" d="M15.53 43.92 A35 35 0 0 1 32.5 19.69" fill="none" stroke-width="16" stroke-linecap="round"></path>
  <path class="ring" d="M53.23 13.14 A37 37 0 0 1 77.49 25.24" fill="none" stroke-width="11" stroke-linecap="round"></path>
  <ellipse class="spot" cx="51.5" cy="50.5" rx="11.5" ry="10" transform="rotate(-18 51.5 50.5)"></ellipse>
</svg>`;
P("ocelle-brand-mark", class extends j {
	static properties = {
		ground: {
			type: String,
			reflect: !0
		},
		tone: {
			type: String,
			reflect: !0
		},
		label: { type: String }
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: inline-block;
      block-size: var(--ocelle-icon-size);
      inline-size: max-content;
      aspect-ratio: 1;
      vertical-align: middle;
      flex: none;
    }

    :host([hidden]) {
      display: none;
    }

    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    @media not (forced-colors: active) {
      .ring {
        stroke: var(--ocelle-color-ink);
      }

      .spot {
        fill: var(--ocelle-color-accent);
      }

      :host([ground="chrome"]) .ring {
        stroke: var(--ocelle-color-chrome-ink);
      }

      :host([tone="mono"]) .ring {
        stroke: currentColor;
      }

      :host([tone="mono"]) .spot {
        fill: currentColor;
      }
    }

    @media (forced-colors: active) {
      .ring {
        stroke: currentColor;
      }

      .spot {
        fill: currentColor;
      }
    }
  `;
	#e = this.attachInternals();
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	updated() {
		jt(this.#e, R(this.label, this.getAttribute("aria-label")), !0);
	}
	render() {
		return Fn;
	}
}), P("ocelle-top-bar", class extends j {
	static properties = {
		productName: {
			type: String,
			attribute: "product-name"
		},
		showMenu: {
			type: Boolean,
			attribute: "show-menu"
		},
		menuLabel: {
			type: String,
			attribute: "menu-label"
		},
		menuExpanded: {
			type: Boolean,
			attribute: "menu-expanded"
		}
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]),
    [part="actions"][hidden],
    .brand-accessory[hidden] {
      display: none;
    }

    [part="bar"] {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "menu brand actions";
      align-items: center;
      box-sizing: border-box;
      min-block-size: var(--ocelle-shell-topbar-height);
      padding-inline: var(--ocelle-space-3);
      font-family: var(--ocelle-font-sans);
      line-height: var(--ocelle-line-height-normal);
    }

    [part="brand"] {
      grid-area: brand;
      display: flex;
      align-items: center;
      gap: var(--ocelle-space-2);
      min-inline-size: 0;
      font-size: var(--ocelle-font-size-md);
      font-weight: var(--ocelle-font-weight-strong);
    }

    .product {
      min-inline-size: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .brand-accessory {
      flex: none;
    }

    [part="actions"] {
      grid-area: actions;
      display: flex;
      flex-wrap: wrap;
      justify-content: end;
      align-items: center;
      gap: var(--ocelle-space-2);
      margin-inline-start: var(--ocelle-space-2);
    }

    [part="menu-button"] {
      grid-area: menu;
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      min-inline-size: var(--ocelle-target-min);
      min-block-size: var(--ocelle-target-min);
      margin-inline-end: var(--ocelle-space-2);
      padding: 0;
      border: var(--ocelle-border-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    [part="menu-button"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media not (forced-colors: active) {
      [part="bar"] {
        background: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
      }

      [part="menu-button"]:hover {
        background: var(--ocelle-color-chrome-hover);
      }
    }

    @media (forced-colors: active) {
      [part="menu-button"] {
        border-color: ButtonText;
        color: ButtonText;
      }

      [part="menu-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	#e = new Nt(this);
	constructor() {
		super(), this.productName = "", this.showMenu = !1, this.menuLabel = "Open navigation", this.menuExpanded = !1;
	}
	render() {
		return D`
      <div part="bar">
        ${this.showMenu ? D`
          <button part="menu-button" type="button" aria-label=${R(this.menuLabel, null) ?? "Open navigation"}
            aria-expanded=${String(this.menuExpanded)} @click=${this.#t}>
            <ocelle-icon name="menu"></ocelle-icon>
          </button>
        ` : A}
        <div part="brand">
          <ocelle-brand-mark ground="chrome"></ocelle-brand-mark>
          <span class="product">${this.productName}</span>
          <span class="brand-accessory" ?hidden=${this.#e.empty("brand-accessory")}><slot name="brand-accessory"></slot></span>
        </div>
        <div part="actions" ?hidden=${this.#e.empty("actions")}><slot name="actions"></slot></div>
      </div>
    `;
	}
	#t() {
		this.dispatchEvent(new CustomEvent("ocelle-top-bar-menu-request", {
			detail: { expanded: !this.menuExpanded },
			bubbles: !0,
			composed: !0
		}));
	}
});
// src/ocelle-app-shell.ts
var In = "--ocelle-app-shell-narrow-below", Ln = "--ocelle-app-shell-collapse-below", Rn = "nav:not([role]), [role=navigation], ocelle-context-sidebar:not([role]), ocelle-personal-rail:not([role])", zn = "nav, [role=navigation], ocelle-context-sidebar, ocelle-personal-rail, div, span, p, ul, ol, li, section, article, aside", Bn = /* @__PURE__ */ new WeakMap();
function Vn(e, t) {
	return [...e.children].filter((e) => e.getAttribute("slot") === t);
}
function Hn(e) {
	return e.flatMap((e) => e instanceof yn ? [e] : [...e.querySelectorAll("ocelle-nav-item")]);
}
function Un(e) {
	return e instanceof Text ? e.data.trim() !== "" : !(e instanceof Element) || e.matches("[hidden], template, script") ? !1 : !e.matches(zn) || [...e.childNodes].some(Un);
}
function Wn(e, t) {
	let n = "empty";
	for (let r of e) {
		let e = Gn(r, t);
		e === "supplied" ? n = e : e === "bare" && n === "empty" && (n = "bare");
	}
	return n;
}
function Gn(e, t) {
	if (e instanceof Text) return e.data.trim() === "" ? "empty" : "bare";
	if (!(e instanceof Element) || e.matches("[hidden], template, script, style")) return "empty";
	let n = e.shadowRoot;
	if (n !== null && t.add(n), e instanceof HTMLSlotElement) return Wn(e.assignedNodes({ flatten: !0 }), t);
	let r = Wn((n ?? e).childNodes, t);
	return e.matches(Rn) ? r === "empty" ? "empty" : "supplied" : r === "supplied" || n !== null || e.matches(zn) ? r : "bare";
}
function Kn(e) {
	let t = e.getRootNode();
	return e.assignedSlot ?? e.parentElement ?? (t instanceof ShadowRoot ? t.host : null);
}
function qn(e, t) {
	for (let n = e; n !== null; n = Kn(n)) if (n === t) return !0;
	return !1;
}
function Jn(e) {
	return e.getClientRects().length > 0 && getComputedStyle(e).visibility === "visible";
}
function Yn(e, t, n) {
	let r = kn(e);
	if (r === void 0) return;
	let i = An(r, t, n);
	return Number.isFinite(i) ? i : void 0;
}
P("ocelle-app-shell", class extends j {
	static styles = o`
    :host {
      display: block;
      box-sizing: border-box;
      contain: inline-size;
      min-inline-size: 0;
    }

    :host([hidden]),
    [part="navigation"][hidden] {
      display: none;
    }

    .frame {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr);
      grid-template-areas: "rail sidebar main";
    }

    .rail {
      grid-area: rail;
      inline-size: var(--ocelle-shell-rail-width);
    }

    .sidebar {
      grid-area: sidebar;
      inline-size: var(--ocelle-shell-sidebar-width);
    }

    .frame[data-compact-sidebar] .sidebar {
      inline-size: var(--ocelle-shell-rail-width);
    }

    .drawer-navigation [part="navigation"] {
      inline-size: auto;
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }

    [part="main"] {
      grid-area: main;
      box-sizing: border-box;
      min-inline-size: 0;
      padding: var(--ocelle-gutter);
      overflow-wrap: anywhere;
    }

    [part="main"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      [part="main"]:focus-visible {
        outline-color: Highlight;
      }
    }

    [part="main"].flush-block-end {
      padding-block-end: 0;
    }

    [part="main"].flush-inline-end {
      padding-inline-end: 0;
    }

    @media not (forced-colors: active) {
      .rail {
        color-scheme: dark;
        background: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
        --ocelle-color-link: var(--ocelle-color-chrome-ink);
        --ocelle-color-link-hover: var(--ocelle-color-chrome-ink);
      }

      .sidebar {
        background: var(--ocelle-color-rail);
      }
    }
  `;
	static properties = {
		layout: {},
		productName: { attribute: "product-name" },
		menuLabel: { attribute: "menu-label" },
		drawerLabel: { attribute: "drawer-label" },
		closeLabel: { attribute: "close-label" },
		railLabel: { attribute: "rail-label" },
		sidebarLabel: { attribute: "sidebar-label" },
		narrowBelow: { attribute: "narrow-below" },
		collapseBelow: { attribute: "collapse-below" },
		flushBlockEnd: {
			type: Boolean,
			attribute: "flush-block-end"
		},
		flushInlineEnd: {
			type: Boolean,
			attribute: "flush-inline-end"
		}
	};
	#e = "expanded";
	#t = "mission";
	#n;
	#r;
	#i;
	#a;
	#o;
	#s;
	#c;
	#l = "closed";
	#u;
	#d = !1;
	#f = Symbol();
	#p = /* @__PURE__ */ new Set();
	#m = new wn();
	#h = new ResizeObserver(() => {
		this.remeasure();
	});
	#g = new MutationObserver(() => {
		this.requestUpdate();
	});
	#_ = new MutationObserver(() => {
		this.requestUpdate();
	});
	#v(e) {
		this.#_.disconnect();
		for (let t of e) this.#_.observe(t, {
			attributes: !0,
			attributeFilter: [
				"slot",
				"name",
				"hidden",
				"role"
			],
			childList: !0,
			characterData: !0,
			subtree: !0
		});
	}
	constructor() {
		super(), this.productName = "", this.menuLabel = "Open navigation", this.drawerLabel = "Navigation", this.closeLabel = "Close navigation", this.railLabel = "Account", this.sidebarLabel = "Workspace", this.flushBlockEnd = !1, this.flushInlineEnd = !1;
	}
	get tier() {
		return this.#e;
	}
	get contentTarget() {
		return this.shadowRoot?.querySelector("main") ?? null;
	}
	connectedCallback() {
		super.connectedCallback(), this.#h.observe(this, { box: "border-box" }), this.#g.observe(this, {
			attributes: !0,
			attributeFilter: [
				"slot",
				"hidden",
				"role"
			],
			childList: !0,
			characterData: !0,
			subtree: !0
		}), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#h.disconnect(), this.#g.disconnect(), this.#_.disconnect(), this.#o = void 0, this.#s = void 0, this.#u = void 0, this.#l = "closed", this.#d = !1, this.#N([], []);
	}
	remeasure() {
		this.isConnected && this.requestUpdate();
	}
	willUpdate() {
		let e = L();
		!this.#x && e !== null && (e === this.#A() || this.#k().some((t) => qn(e, t))) && (this.#s = e);
		let t = Vn(this, "rail"), n = Vn(this, "sidebar");
		this.#e = this.#M(), this.#t = this.layout === "project" || this.layout === "personal" ? this.layout : "mission";
		let r = /* @__PURE__ */ new Set();
		this.#n = this.#t === "mission" ? Wn(t, r) : "empty", this.#r = Wn(n, r), this.#v(r), this.#i = Vn(this, "brand-accessory").some(Un), this.#a = Vn(this, "actions").some(Un), this.#b && (this.#e !== "narrow" || !this.#S) && (this.#l = "closing");
		let i = this.#t === "personal" ? [] : n;
		this.#N(this.#n === "empty" ? [] : t, i);
	}
	get #y() {
		return !this.#x && this.#t !== "personal" && this.#e === "collapsed";
	}
	get #b() {
		return this.#l === "open";
	}
	get #x() {
		return this.#l !== "closed";
	}
	get #S() {
		return this.#n !== "empty" || this.#r !== "empty";
	}
	render() {
		return D`
      <slot name="skip-link"></slot>
      <ocelle-top-bar .productName=${this.productName} .menuLabel=${this.menuLabel}
        .showMenu=${this.#e === "narrow" && this.#S} .menuExpanded=${this.#b}
        @ocelle-top-bar-menu-request=${this.#w}>
        ${this.#i ? D`<slot name="brand-accessory" slot="brand-accessory"></slot>` : A}
        ${this.#a ? D`<slot name="actions" slot="actions"></slot>` : A}
      </ocelle-top-bar>
      <div class="frame" ?data-compact-sidebar=${this.#y}>
        ${this.#x ? A : this.#C(!1)}
        <main part="main" tabindex="-1"
          class=${I({
			"flush-block-end": this.flushBlockEnd,
			"flush-inline-end": this.flushInlineEnd
		})}>
          <slot></slot>
        </main>
      </div>
      <ocelle-drawer .open=${this.#b}
        .label=${R(this.drawerLabel, null) ?? "Navigation"}
        .closeLabel=${R(this.closeLabel, null) ?? "Close navigation"}
        @focusin=${this.#T}
        @ocelle-drawer-close-request=${this.#E}
        @ocelle-drawer-close=${this.#D}>
        ${this.#x ? D`<div class="drawer-navigation">${this.#C(!0)}</div>` : A}
      </ocelle-drawer>
    `;
	}
	#C(e) {
		return D`
      ${this.#j("rail", this.#n, this.railLabel, e)}
      ${this.#j("sidebar", this.#r, this.sidebarLabel, e)}
    `;
	}
	firstUpdated() {
		let e = this.renderRoot.querySelector("ocelle-drawer");
		e !== null && Wt(e, () => this.#F()[0]);
	}
	#w = (e) => {
		e.composedPath()[0] === e.currentTarget && (e.stopPropagation(), !(!e.detail.expanded || this.#x || this.#e !== "narrow" || !this.#S) && (this.#A()?.focus(), this.#u = void 0, this.#l = "open", this.requestUpdate()));
	};
	#T = (e) => {
		let t = e.composedPath()[0];
		this.#b && t instanceof Element && (this.#u = t);
	};
	#E = (e) => {
		let t = e.currentTarget;
		t instanceof nn && queueMicrotask(() => {
			this.#b && !t.open && (this.#l = "closing", this.requestUpdate());
		});
	};
	#D = (e) => {
		let t = e.currentTarget;
		t instanceof nn && e.composedPath()[0] === t && this.#x && (this.#d = !0, this.#l = "closed", this.requestUpdate());
	};
	#O() {
		return this.renderRoot.querySelector("ocelle-drawer")?.shadowRoot?.querySelector("[part=\"close-button\"]");
	}
	updated() {
		this.#P();
	}
	#k() {
		return [...this.renderRoot.querySelectorAll("[part=\"navigation\"]")];
	}
	#A() {
		return this.renderRoot.querySelector("ocelle-top-bar")?.shadowRoot?.querySelector("button");
	}
	#j(e, t, n, r) {
		let i = t === "bare";
		return D`
      <div part="navigation" class=${e}
        ?hidden=${t === "empty" || !r && this.#e === "narrow"}
        role=${i ? "navigation" : A}
        aria-label=${i ? R(n, null) ?? (e === "rail" ? "Account" : "Workspace") : A}>
        <slot name=${e}></slot>
      </div>
    `;
	}
	#M() {
		if (this.getClientRects().length === 0) return this.#e;
		let e = getComputedStyle(this), t = Number.parseFloat(e.inlineSize);
		if (!Number.isFinite(t)) return this.#e;
		let n = [
			e.paddingInlineStart,
			e.paddingInlineEnd,
			e.borderInlineStartWidth,
			e.borderInlineEndWidth
		], r = e.boxSizing === "border-box" ? t : t + n.reduce((e, t) => e + Number.parseFloat(t), 0), i = Number.parseFloat(getComputedStyle(this.ownerDocument.documentElement).fontSize), a = Number.parseFloat(e.fontSize), o = 45 * i, s = 68.75 * i, c = Yn(this.narrowBelow, i, a) ?? Yn(e.getPropertyValue(In), i, a) ?? o, l = Yn(this.collapseBelow, i, a) ?? Yn(e.getPropertyValue(Ln), i, a) ?? s;
		return c > l && ([c, l] = [o, s]), Mn(r, c) ? "narrow" : Mn(r, l) ? "collapsed" : "expanded";
	}
	#N(e, t) {
		let n = this.#y, r = t.filter((e) => e instanceof It), i = t.flatMap((e) => e instanceof It ? [...e.children].filter((e) => !e.getAttribute("slot")) : [e]), a = new Set(Hn(e)), o = new Set(Hn(i)), s = /* @__PURE__ */ new Set([...a, ...o]), c = /* @__PURE__ */ new Set([...s, ...r]);
		for (let e of this.#p) c.has(e) || Bn.get(e) !== this.#f || (e instanceof It ? Ft(e, !1) : vn(e, void 0, !1));
		this.#p = c;
		for (let e of s) Bn.set(e, this.#f), vn(e, o.has(e) ? n : void 0, a.has(e));
		for (let e of r) Bn.set(e, this.#f), Ft(e, n);
		this.#m.update(this, n ? i : []);
	}
	async #P() {
		if (!this.isConnected) return;
		let e = Symbol();
		this.#o = e;
		let t = this.#e;
		if (await Promise.all([this.renderRoot.querySelector("ocelle-top-bar")?.updateComplete, ...[...this.#p].map((e) => e.updateComplete)]), e !== this.#o) return;
		let n = L();
		if (this.#x) {
			if (!this.#b) return;
			this.#u === void 0 || Jn(this.#u) || n !== null && Jn(n) || (this.#F()[0] ?? this.#O())?.focus();
		} else {
			let e = this.#s, r = this.#u, i = this.#d;
			if (this.#s = void 0, this.#u = void 0, this.#d = !1, i && (n === null || !Jn(n))) {
				let e = this.#F(), n = e.find((e) => e === r);
				((t === "narrow" ? this.#A() : n ?? e[0]) ?? this.contentTarget)?.focus();
			} else e === void 0 || Jn(e) || n !== null && Jn(n) || ((t === "narrow" ? this.#A() : this.#F()[0]) ?? this.contentTarget)?.focus();
		}
		let r = this.#c;
		this.#c = t, r !== void 0 && t !== r && this.dispatchEvent(new CustomEvent("ocelle-app-shell-tier-change", {
			detail: {
				tier: t,
				previousTier: r
			},
			bubbles: !0,
			composed: !0
		}));
	}
	#F() {
		return this.#k().flatMap((e) => Ot(e).order).filter(({ element: e, kind: t }) => {
			if (t === "opaque" && (e.tabIndex < 0 || !Jn(e))) return !1;
			for (let t = e; t !== null && t !== this; t = Kn(t)) if (t.matches("ocelle-context-sidebar > [slot=head], ocelle-context-sidebar > [slot=footer]")) return !1;
			return !0;
		}).map(({ element: e }) => e);
	}
}), P("ocelle-breadcrumbs", class extends j {
	static properties = {
		label: {},
		items: { attribute: !1 }
	};
	static styles = o`
    :host {
      display: block;
      min-inline-size: 0;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-1) var(--ocelle-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: flex;
      align-items: baseline;
      gap: var(--ocelle-space-2);
      min-inline-size: 0;
      max-inline-size: 100%;
      overflow-wrap: anywhere;
    }

    a {
      min-inline-size: 0;
      color: var(--ocelle-color-link);
    }

    a:hover {
      color: var(--ocelle-color-link-hover);
    }

    a:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    [part="current"] {
      color: var(--ocelle-color-ink);
      font-weight: var(--ocelle-font-weight-strong);
    }

    @media (forced-colors: active) {
      a,
      a:hover {
        color: LinkText;
      }

      a:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	constructor() {
		super(), this.label = "Breadcrumb", this.items = [];
	}
	render() {
		return this.items.length === 0 ? A : D`<nav aria-label=${R(this.label, null) ?? "Breadcrumb"}>
      <ol role="list" part="list">
        ${this.items.map((e, t) => D`
          <li part="item">
            ${t === 0 ? A : D`<span aria-hidden="true">/</span>`}
            ${this.#e(e, t === this.items.length - 1)}
          </li>
        `)}
      </ol>
    </nav>`;
	}
	#e(e, t) {
		if (t) return D`<span part="current" aria-current="page">${e.label}</span>`;
		let n = M(e.href, this.baseURI);
		return n === void 0 ? D`<span data-ancestor>${e.label}</span>` : D`<a part="link" href=${n}>${e.label}</a>`;
	}
});
// src/button-description.ts
function Xn(e, t, n, r) {
	return t instanceof HTMLButtonElement && t.isConnected && n.localName === "ocelle-tooltip" && e.parentElement === n && r.parentElement === n && r.slot === "description" && r.textContent !== "";
}
var Zn = class {
	#e;
	clear() {
		this.#e?.remove();
	}
	compose(e, t, n, r) {
		if (t.length > 0) return this.clear(), [...t.filter((e) => e !== n), n];
		if (r === void 0) return this.clear(), [n];
		let i = this.#e ??= e.ownerDocument.createElement("span");
		return i.hidden = !0, i.textContent !== r && (i.textContent = r), i.parentElement !== e && e.append(i), [i, n];
	}
};
// src/spinner.ts
function Qn(e) {
	return D`<span class="icon-slot spinner" ?hidden=${!e}><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="36 14"></circle></svg></span>`;
}
var $n = o`
  .spinner svg {
    flex: none;
    inline-size: var(--ocelle-icon-size);
    block-size: var(--ocelle-icon-size);
    margin-inline-end: var(--ocelle-space-2);
    animation-name: ocelle-spin;
    animation-duration: calc(var(--ocelle-motion-spin) * 6);
    animation-timing-function: linear;
  }

  @keyframes ocelle-spin {
    to {
      rotate: calc(var(--ocelle-motion-turn) * 6);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner svg {
      animation: none;
    }
  }
`, er = new Intl.Segmenter();
function tr(e) {
	let t = e?.match(/^\p{White_Space}*([^\p{White_Space}]+)\p{White_Space}*$/u)?.[1];
	if (t === void 0 || /\p{Cc}/u.test(t)) return;
	let n = 0;
	for (let { segment: e } of er.segment(t)) if (++n > 2 || /^[\u2800\p{Default_Ignorable_Code_Point}]+$/u.test(e)) return;
	return t;
}
var nr = [
	"aria-expanded",
	"aria-controls",
	"aria-current",
	"aria-haspopup",
	"aria-pressed",
	"aria-label",
	"aria-labelledby",
	"aria-describedby",
	"title"
], rr = [
	["aria-controls", "ariaControlsElements"],
	["aria-labelledby", "ariaLabelledByElements"],
	["aria-describedby", "ariaDescribedByElements"]
];
P("ocelle-button", class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		delegatesFocus: !0
	};
	static properties = {
		variant: {
			type: String,
			reflect: !0
		},
		size: {
			type: String,
			reflect: !0
		},
		flush: {
			type: Boolean,
			reflect: !0
		},
		ground: {
			type: String,
			reflect: !0
		},
		label: { type: String },
		disabled: {
			type: Boolean,
			reflect: !0
		},
		initials: {
			type: String,
			reflect: !0
		},
		busy: {
			type: Boolean,
			reflect: !0
		},
		href: {
			type: String,
			reflect: !0
		},
		target: {
			type: String,
			reflect: !0
		},
		rel: {
			type: String,
			reflect: !0
		},
		download: {
			type: String,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, ...Re.observed(nr)];
	}
	static styles = [
		o`
      :host {
        display: inline-grid;
      }

      :host([hidden]) {
        display: none;
      }

      .control {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-min);
        min-inline-size: var(--ocelle-target-min);
        margin: 0;
        padding-block: 0;
        padding-inline: var(--ocelle-space-4);
        border-style: solid;
        border-width: var(--ocelle-border-width);
        border-radius: var(--ocelle-radius-2);
        font: inherit;
        font-size: var(--ocelle-font-size-md);
        line-height: var(--ocelle-line-height-normal);
        text-align: center;
        cursor: pointer;
      }

      :host([disabled]) .control {
        cursor: default;
      }

      .label {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .icon-row.bare slot[name="icon"]::slotted(*) {
        margin-inline-end: 0 !important;
      }

      .icon-row.bare .spinner svg {
        margin-inline-end: 0;
      }

      :host([size="compact"]) .control {
        min-block-size: var(--ocelle-space-6);
        min-inline-size: var(--ocelle-space-6);
        padding-inline: var(--ocelle-space-2);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
      }

      :host([flush]) .control {
        justify-content: flex-start;
        padding-inline: 0;
        border-style: none;
      }

      :host .control.initials-trigger {
        justify-content: center;
        padding-inline: 0;
      }

      .initials-mark {
        display: grid;
        grid-template-areas: "mark";
        place-items: center;
        inline-size: var(--ocelle-size-avatar);
        block-size: var(--ocelle-size-avatar);
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        line-height: var(--ocelle-line-height-compact);
        color: var(--ocelle-color-on-accent);
      }

      :host([size="compact"]) .initials-mark {
        grid-template-columns: 100%;
        grid-template-rows: 100%;
        inline-size: calc(var(--ocelle-space-6) - 2 * var(--ocelle-border-width));
        block-size: calc(var(--ocelle-space-6) - 2 * var(--ocelle-border-width));
      }

      :host([size="compact"][flush]) .initials-mark {
        inline-size: var(--ocelle-space-6);
        block-size: var(--ocelle-space-6);
      }

      .initials-text {
        position: relative;
        background-clip: text;
        background-color: var(--ocelle-color-accent);
      }

      .initials-mark > * {
        grid-area: mark;
      }

      .initials-mark svg {
        inline-size: 100%;
        block-size: 100%;
        fill: var(--ocelle-color-accent);
      }

      @media not (forced-colors: active) {
        :host([disabled]) .initials-mark {
          color: var(--ocelle-color-disabled-ink);
        }

        :host([disabled]) .initials-text {
          background-color: var(--ocelle-color-disabled-bg);
        }

        :host([disabled]) .initials-mark svg {
          fill: var(--ocelle-color-disabled-bg);
        }

        :host .control {
          background-color: var(--ocelle-color-sheet);
          border-color: var(--ocelle-color-control-border);
          color: var(--ocelle-color-ink);
        }

        :host(:where([variant="quiet"])) .control {
          background-color: transparent;
        }

        :host(:where([variant="primary"])) .control {
          background-color: var(--ocelle-color-accent);
          border-color: var(--ocelle-color-accent-strong);
          color: var(--ocelle-color-on-accent);
        }

        :host(:where([ground="accent-low"], [ground="inset"], [ground="hover-bg"], [ground="state"])) .control {
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:where([ground="chrome"]:not([variant="primary"]))) .control {
          background-color: transparent;
          border-color: var(--ocelle-color-chrome-muted);
          color: var(--ocelle-color-chrome-ink);
        }

        :host .control:where(:hover) {
          background-color: var(--ocelle-color-hover-bg);
          border-color: var(--ocelle-color-hover-border);
        }

        :host .control:where(:active) {
          background-color: var(--ocelle-color-active-bg);
          border-color: var(--ocelle-color-hover-border);
        }

        :host(:where([variant="primary"])) .control:where(:hover) {
          background-color: var(--ocelle-color-accent-hover);
        }

        :host(:where([variant="primary"])) .control:where(:active) {
          background-color: var(--ocelle-color-accent);
        }

        :host(:where([ground="chrome"])) .control:where(:hover, :active) {
          border-color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([ground="chrome"]:not([variant="primary"]))) .control:where(:hover) {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host(:where([ground="chrome"]:not([variant="primary"]))) .control:where(:active) {
          background-color: var(--ocelle-color-chrome-active);
        }

        :host(:where([flush])) .control {
          background-color: transparent;
          color: var(--ocelle-color-ink);
        }

        :host(:where([flush][ground="chrome"])) .control {
          color: var(--ocelle-color-chrome-ink);
        }

        :host(:where([flush])) .control:where(:hover) {
          background-color: var(--ocelle-color-hover-bg);
        }

        :host(:where([flush])) .control:where(:active) {
          background-color: var(--ocelle-color-active-bg);
        }

        :host(:where([flush][ground="chrome"])) .control:where(:hover) {
          background-color: var(--ocelle-color-chrome-hover);
        }

        :host(:where([flush][ground="chrome"])) .control:where(:active) {
          background-color: var(--ocelle-color-chrome-active);
        }

        :host(:where([disabled])) .control {
          background-color: var(--ocelle-color-disabled-bg);
          border-color: var(--ocelle-color-disabled-ink);
          color: var(--ocelle-color-disabled-ink);
        }

        :host(:where([disabled][variant="quiet"], [disabled][flush], [disabled][ground="chrome"]:not([variant="primary"]))) .control {
          background-color: transparent;
        }
      }

      @media (forced-colors: active) {
        .initials-mark {
          forced-color-adjust: none;
          color: ButtonText;
        }

        .initials-text {
          background-color: ButtonFace;
        }

        .initials-mark svg {
          fill: ButtonFace;
          stroke: currentColor;
        }

        :host([disabled]) .initials-mark {
          color: GrayText;
        }

        :host([flush]) .control:where(:hover, :active) {
          outline-style: dashed;
          outline-width: var(--ocelle-focus-width);
          outline-color: Highlight;
          outline-offset: var(--ocelle-focus-offset);
        }

        :host([flush]) .control:focus-visible {
          outline-style: solid;
        }

        :host([flush][disabled]) .control {
          outline-style: none;
        }

        :host([disabled]) .control {
          color: GrayText;
          border-color: GrayText;
        }
      }
    `,
		Ve,
		We,
		$n
	];
	#e = new Re(this, nr, (e) => {
		rr.some(([t]) => t === e) && this.#d(), this.requestUpdate();
	});
	#t = {
		"aria-controls": [],
		"aria-labelledby": [],
		"aria-describedby": []
	};
	#n;
	#r;
	#i = this.#m();
	#a = this.attachInternals();
	#o = !1;
	#s = !1;
	#c = new MutationObserver(() => {
		this.#l();
	});
	constructor() {
		super(), this.flush = !1, this.disabled = !1, this.busy = !1, Be(this, () => this.#p(), () => this.#f() === "available"), this.#c.observe(this, {
			characterData: !0,
			childList: !0,
			subtree: !0
		});
	}
	#l() {
		let e = this.renderRoot.querySelector(".label slot");
		this.#o = (e?.assignedNodes({ flatten: !0 }) ?? []).map((e) => e.textContent).join("").trim() !== "", this.requestUpdate();
	}
	#u(e) {
		this.#s = e.target.assignedElements({ flatten: !0 }).length > 0, this.requestUpdate();
	}
	attributeChangedCallback(e, t, n) {
		this.#e.handle(e, n), super.attributeChangedCallback(e, t, n);
	}
	connectedCallback() {
		this.#e.connected(), this.#d(), this.requestUpdate(), super.connectedCallback();
	}
	#d() {
		for (let [e] of rr) this.#t[e] = ze(this, this.#e.get(e));
	}
	#f() {
		return Le(this.disabled, this.busy);
	}
	#p() {
		return this.renderRoot.querySelector(".control");
	}
	#m() {
		let e = () => this.isConnected ? this.#p() : null;
		return {
			get control() {
				return e();
			},
			describe: (e, t) => {
				Xn(this, this.#p(), e, t) && (this.#n?.owner !== e || this.#n.node !== t) && (this.#n = {
					owner: e,
					node: t
				}, this.requestUpdate());
			},
			undescribe: (e, t) => {
				this.#n?.owner === e && this.#n.node === t && (this.#n = void 0, this.requestUpdate());
			}
		};
	}
	click() {
		this.#p()?.click();
	}
	#h(e) {
		this.#f() === "available" && (M(this.href, document.baseURI) !== void 0 && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) || this.dispatchEvent(new CustomEvent("ocelle-button-activate", {
			bubbles: !0,
			composed: !0,
			cancelable: !0,
			detail: {}
		})) || e.preventDefault());
	}
	#g() {
		if (this.#t["aria-labelledby"].length > 0) return;
		let e = this.label?.trim() ?? "";
		return this.#e.get("aria-label") ?? (e === "" ? void 0 : e);
	}
	#_() {
		let e = this.#e.get("aria-current");
		return e === "false" ? void 0 : e;
	}
	render() {
		let e = (e) => this.#e.get(e) ?? A, t = this.#f(), n = t === "unavailable", r = M(this.href, document.baseURI), i = r === void 0 && !this.#o && !this.#s ? tr(this.initials) : void 0, a = i === void 0 || n ? A : D`<span class="initials-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5"></circle></svg><span class="initials-text">${i}</span></span>`, o = D`<span class=${this.#o ? "icon-row" : "icon-row bare"}><span class="icon-slot" aria-hidden="true" ?hidden=${n}><slot name="icon" @slotchange=${this.#u}></slot></span>${Qn(n)}${a}<span class="label"><slot @slotchange=${this.#l}></slot></span></span>`;
		if (r !== void 0) {
			let i = t === "available", a = this.rel ?? (this.target === "_blank" ? "noopener" : void 0);
			return D`<a part="control" class="control" href=${i ? r : A} target=${i ? this.target ?? A : A} rel=${i ? a ?? A : A} download=${i ? this.download ?? A : A} role=${i ? A : "link"} tabindex=${n ? "0" : A} aria-disabled=${i ? A : "true"} aria-busy=${n ? "true" : A} aria-label=${this.#g() ?? A} aria-expanded=${e("aria-expanded")} aria-current=${this.#_() ?? A} aria-haspopup=${e("aria-haspopup")} title=${e("title")} @click=${this.#h}>${o}</a>`;
		}
		return D`<button part="control" class=${i === void 0 ? "control" : "control initials-trigger"} type="button" ?disabled=${this.disabled} aria-disabled=${n ? "true" : A} aria-busy=${n ? "true" : A} aria-label=${this.#g() ?? A} aria-expanded=${e("aria-expanded")} aria-current=${this.#_() ?? A} aria-haspopup=${e("aria-haspopup")} aria-pressed=${e("aria-pressed")} title=${e("title")} @click=${this.#h}>${o}</button>`;
	}
	#v(e) {
		return e.length > 0 ? e : this.#s && this.#g() === void 0 ? [...this.renderRoot.querySelectorAll(".label")] : null;
	}
	#y(e, t) {
		let n = this.#n;
		if (n === void 0 || !Xn(this, e, n.owner, n.node)) return this.#n = void 0, this.#r?.clear(), t;
		let r = this.#t["aria-labelledby"].length > 0 || this.#g() !== void 0 || this.#o;
		return this.#r ??= new Zn(), this.#r.compose(e, t, n.node, r ? this.#e.get("title") : void 0);
	}
	updated() {
		let e = this.#p();
		if (e !== null) for (let [t, n] of rr) {
			let r = this.#t[t], i = t === "aria-describedby" ? this.#y(e, r) : r;
			e[n] = t === "aria-labelledby" ? this.#v(i) : i.length === 0 ? null : i;
		}
		let t = [
			["expanded", this.#e.get("aria-expanded") === "true"],
			["pressed", M(this.href, document.baseURI) === void 0 && this.#e.get("aria-pressed") === "true"],
			["current", this.#_() !== void 0]
		];
		for (let [e, n] of t) n ? this.#a.states.add(e) : this.#a.states.delete(e);
		cn(this, this.#i);
	}
});
// src/card-context.ts
var ir = "ocelle-card", ar = "ocelle-section-header";
function or(e) {
	let t = e.assignedSlot;
	if (t?.name !== "header") return !1;
	let n = t.getRootNode();
	return n instanceof ShadowRoot && n.host.localName === ir && n.host.getAttribute("density") === "compact";
}
function sr(e) {
	return typeof e.requestUpdate == "function";
}
function cr(e, t) {
	let n = e.assignedElements().filter((e) => e.localName === ar);
	for (let e of /* @__PURE__ */ new Set([...n, ...t])) sr(e) && e.requestUpdate();
	return n;
}
P("ocelle-card", class extends j {
	static properties = {
		density: {
			type: String,
			reflect: !0
		},
		inset: {
			type: Boolean,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: block;
      box-sizing: border-box;
      padding: var(--ocelle-space-7);
      border: var(--ocelle-border-width) solid var(--ocelle-color-rule);
      border-radius: var(--ocelle-radius-row);
    }

    :host([hidden]) {
      display: none;
    }

    :host([density="compact"]) {
      padding: var(--ocelle-space-5);
    }

    .layout {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-2);
    }

    :host([density="compact"]) .layout {
      gap: var(--ocelle-space-4);
    }

    .empty {
      display: none;
    }

    ::slotted(:nth-child(1 of :not([slot]):not([hidden]))) {
      margin-block-start: 0;
    }

    ::slotted(:nth-last-child(1 of :not([slot]):not([hidden]))) {
      margin-block-end: 0;
    }

    @media not (forced-colors: active) {
      :host {
        background-color: var(--ocelle-color-sheet);
      }

      :host([inset]) {
        background-color: var(--ocelle-color-inset);
      }
    }
  `;
	#e = new Nt(this);
	#t = [];
	#n = (e) => {
		this.#t = cr(e.currentTarget, this.#t);
	};
	updated(e) {
		let t = this.renderRoot.querySelector("slot[name=\"header\"]");
		e.has("density") && t !== null && (this.#t = cr(t, this.#t));
	}
	render() {
		return D`<div class="layout">
      <div class=${this.#e.empty("header") ? "empty" : A}><slot name="header" @slotchange=${this.#n}></slot></div>
      <div class=${this.#e.empty("") ? "empty" : A}><slot></slot></div>
    </div>`;
	}
});
// ../../node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directives/if-defined.js
var B = (e) => e ?? A;
// src/overflow-region.ts
function lr(e, t, n) {
	let r = t - n, i = Math.abs(e);
	return {
		overflowing: r > 1,
		offStart: i > 1,
		offEnd: r - i > 1
	};
}
function ur({ ring: e, box: t, fade: n, direction: r }) {
	let i = t.scrollWidth - t.clientWidth, a = Math.abs(t.scrollLeft), o = (r === "ltr" ? e.left - t.left : t.right - e.right) + a, s = (r === "ltr" ? e.right - t.left : t.right - e.left) + a, c = (e) => e > 1, l = (e) => i - e > 1, u = (e) => e + (c(e) ? n : 0), d = (e) => e + t.clientWidth - (l(e) ? n : 0), f = (e) => o >= u(e) && s <= d(e), p = a;
	o < u(a) ? p = o - n > 1 ? o - n : 0 : s > d(a) && (p = s - t.clientWidth + n < i - 1 ? s - t.clientWidth + n : i);
	let m = !1, h = !1;
	return f(p) || (p = Math.min(Math.max(o, 0), i), m = c(p) && o < p + n, h = l(p) && s > p + t.clientWidth - n), {
		scrollLeft: r === "ltr" ? p : 0 - p,
		suppressStart: m,
		suppressEnd: h
	};
}
function dr(e, t, n, r, i) {
	let a = t - n;
	return {
		overflowingBlock: a > 1,
		offBlockEnd: a - e > 1,
		room: n - r >= 2 * i
	};
}
function fr({ ring: e, box: t, pinnedEnd: n, fade: r, before: i }) {
	let a = t.scrollHeight - t.clientHeight, o = t.scrollTop, s = e.top - t.top + o, c = e.bottom - t.top + o, l = i ? 0 : n, u = t.clientHeight - n >= 2 * r, d = (e) => u && a - e > 1, f = (e) => e + t.clientHeight - (d(e) ? r : 0), p = (e) => s >= e + l, m = o;
	if (c > f(o)) {
		let e = u ? r : 0;
		m = c - t.clientHeight + e < a - 1 ? c - t.clientHeight + e : a;
	}
	let h = !1;
	return p(m) || (m = Math.min(Math.max(s - l, 0), a), h = d(m) && c > m + t.clientHeight - r), {
		scrollTop: m,
		suppressEnd: h
	};
}
function pr(e, t) {
	let n = e?.trim() ?? "";
	if (n !== "") return n;
	let r = t?.trim() ?? "";
	return r === "" ? void 0 : r;
}
var mr = o`
  .region-frame {
    position: relative;
    outline: none;
  }

  .region-box {
    overflow-x: auto;
    overflow-y: hidden;
    border: 0;
    padding-block: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width));
    outline: none;
  }

  .region-track {
    inline-size: max-content;
    min-inline-size: 100%;
    box-sizing: border-box;
    padding-inline: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width));
  }

  .region-ring,
  .region-edge {
    position: absolute;
    inset-block-start: 0;
    pointer-events: none;
  }

  /* The ring overlay is laid out only while it shows a ring, so at rest it overlaps no content. */
  .region-ring {
    display: none;
    inset-block-end: 0;
    inset-inline: 0;
  }

  .region-box:focus-visible ~ .region-ring,
  .region-frame:focus-visible > .region-ring {
    display: block;
    outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
    outline-offset: calc(var(--ocelle-focus-width) * -1);
  }

  /* The edges measure the fade depth with their inline size; they take the box's block size only to draw a line. */
  .region-edge {
    inline-size: var(--ocelle-scroller-fade-size);
    block-size: 0;
    box-sizing: border-box;
  }

  .region-edge.start {
    inset-inline-start: 0;
  }

  .region-edge.end {
    inset-inline-end: 0;
  }

  @media not (forced-colors: active) {
    .region-box[data-fade="start"],
    .region-box[data-fade="end"],
    .region-box[data-fade="both"] {
      mask-position: left top, left bottom;
      mask-origin: border-box;
      mask-clip: border-box;
      mask-repeat: no-repeat;
      mask-composite: add;
    }

    .region-box[data-fade="start"],
    :host(:dir(rtl)) .region-box[data-fade="end"] {
      mask-image: linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size)), linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink));
    }

    .region-box[data-fade="end"],
    :host(:dir(rtl)) .region-box[data-fade="start"] {
      mask-image: linear-gradient(to left, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size)), linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink));
    }

    .region-box[data-fade="both"] {
      mask-image:
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size), var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink));
    }
  }

  @media (forced-colors: active) {
    .region-edge {
      block-size: 100%;
    }

    .region-box:focus-visible ~ .region-ring,
    .region-frame:focus-visible > .region-ring {
      outline-color: Highlight;
    }

    .region-box[data-fade="start"] ~ .region-edge.start,
    .region-box[data-fade="both"] ~ .region-edge.start {
      border-inline-start: var(--ocelle-border-width) solid CanvasText;
    }

    .region-box[data-fade="end"] ~ .region-edge.end,
    .region-box[data-fade="both"] ~ .region-edge.end {
      border-inline-end: var(--ocelle-border-width) solid CanvasText;
    }
  }

  /*
   * The block-axis option (019 contracts/overflow-region-block-axis.md § Stylesheet): only while the module writes
   * data-axis="both" (the option on and the box overflowing in the block axis) the box scrolls in the block axis, with
   * no scrollbar-gutter, and the mask has four layers, top first: the opaque layer over the block-axis scrollbar on its
   * side (the right in LTR, the left under rtl), the opaque layer over the inline-axis scrollbar, the block-end fade
   * (opaque while it is off), and the inline fade (opaque while it is off); the block-end fade intersects the inline
   * fade and the two opaque layers are added over them. The per-instance sheet sizes the layers.
   */
  .region-box[data-axis="both"] {
    overflow-y: auto;
  }

  /* The block-end fade's depth measure: zero-wide outside forced colours, so it covers no content. */
  .region-edge.block-end {
    inset-block-start: auto;
    inset-block-end: 0;
    inset-inline-start: 0;
    inline-size: 0;
    block-size: var(--ocelle-scroller-fade-size);
  }

  @media not (forced-colors: active) {
    .region-box[data-axis="both"][data-fade="start"],
    .region-box[data-axis="both"][data-fade="end"],
    .region-box[data-axis="both"][data-fade="both"],
    .region-box[data-axis="both"][data-block-fade="end"] {
      mask-position: right top, left bottom, left top, left top;
      mask-origin: border-box;
      mask-clip: border-box;
      mask-repeat: no-repeat;
      mask-composite: add, add, intersect, add;
    }

    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="start"],
    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="end"],
    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="both"],
    :host(:dir(rtl)) .region-box[data-axis="both"][data-block-fade="end"] {
      mask-position: left top, left bottom, right top, right top;
    }

    .region-box[data-axis="both"][data-block-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to bottom, var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink));
    }

    .region-box[data-axis="both"][data-fade="start"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    .region-box[data-axis="both"][data-fade="start"][data-block-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to bottom, var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    .region-box[data-axis="both"][data-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to left, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    .region-box[data-axis="both"][data-fade="end"][data-block-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to bottom, var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(to left, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    .region-box[data-axis="both"][data-fade="both"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size), var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent);
    }

    .region-box[data-axis="both"][data-fade="both"][data-block-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to bottom, var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size), var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent);
    }

    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="start"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to left, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="start"][data-block-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to bottom, var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(to left, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }

    :host(:dir(rtl)) .region-box[data-axis="both"][data-fade="end"][data-block-fade="end"] {
      mask-image:
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(var(--ocelle-color-ink), var(--ocelle-color-ink)),
        linear-gradient(to bottom, var(--ocelle-color-ink) calc(100% - var(--ocelle-scroller-fade-size)), transparent),
        linear-gradient(to right, transparent, var(--ocelle-color-ink) var(--ocelle-scroller-fade-size));
    }
  }

  @media (forced-colors: active) {
    .region-edge.block-end {
      inset-inline: 0;
      inline-size: auto;
      block-size: var(--ocelle-scroller-fade-size);
    }

    .region-box[data-block-fade="end"] ~ .region-edge.block-end {
      border-block-end: var(--ocelle-border-width) solid CanvasText;
    }
  }
`;
function hr(e) {
	for (let t = e; t !== null; t = t.parentElement ?? t.getRootNode().host ?? null) if (t.inert) return !0;
	return !1;
}
function gr(e) {
	return e.tabIndex >= 0 && !e.matches(":disabled") && !hr(e) && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
}
function _r(e) {
	return e instanceof HTMLSlotElement ? e.assignedElements() : [...e.children];
}
function vr(e) {
	for (let t of e) {
		if (t instanceof HTMLElement && gr(t)) return t;
		let e = t.shadowRoot, n = vr(_r(e ?? t));
		if (n !== void 0) return e?.delegatesFocus === !0 && t instanceof HTMLElement ? t : n;
	}
}
var yr = class {
	overflowing = !1;
	offStart = !1;
	offEnd = !1;
	fadeStart = !1;
	fadeEnd = !1;
	name;
	offBlockEnd = !1;
	fadeBlockEnd = !1;
	#e;
	#t;
	#n;
	#r;
	#i;
	#a;
	#o = new CSSStyleSheet();
	#s = new ResizeObserver(() => {
		this.#b();
	});
	#c = null;
	#l = null;
	#u;
	#d = {
		start: !1,
		end: !1
	};
	#f = 0;
	#p = !1;
	#m = !1;
	#h = !1;
	#g = 0;
	#_ = "";
	constructor(e, t) {
		this.#e = e, this.#t = t.box, this.#n = t.role ?? "group", this.#r = t.step ?? 40, this.#i = t.blockAxis ?? (() => !1), this.#a = t.blockStartBox ?? (() => null), this.#o.replaceSync(".region-box {}"), e.addController(this);
	}
	get fadeAttribute() {
		return this.fadeStart ? this.fadeEnd ? "both" : "start" : this.fadeEnd ? "end" : void 0;
	}
	setLabel(e) {
		this.#u = e, this.#S();
	}
	hostConnected() {
		let e = this.#e.shadowRoot;
		e !== null && !e.adoptedStyleSheets.includes(this.#o) && (e.adoptedStyleSheets = [...e.adoptedStyleSheets, this.#o]), this.#e.addEventListener("keydown", this.#T), this.#e.addEventListener("focusin", this.#E), this.#e.addEventListener("focusout", this.#O), this.#c !== null && this.#v(this.#c);
	}
	hostUpdated() {
		let e = this.#t(), t = this.#i(), n = t !== this.#m;
		this.#m = t, e === this.#c ? n && this.#b() : (this.#c !== null && this.#y(this.#c), this.#c = e, e !== null && this.#v(e));
	}
	hostDisconnected() {
		this.#s.disconnect(), this.#e.removeEventListener("keydown", this.#T), this.#e.removeEventListener("focusin", this.#E), this.#e.removeEventListener("focusout", this.#O);
	}
	#v(e) {
		this.#s.observe(e, { box: "border-box" });
		let t = e.querySelector(".region-track");
		this.#l = t, t !== null && this.#s.observe(t), e.addEventListener("scroll", this.#k, { passive: !0 }), e.addEventListener("slotchange", this.#A), e.closest(".region-frame")?.addEventListener("focusout", this.#w);
	}
	#y(e) {
		this.#s.unobserve(e), this.#l !== null && this.#s.unobserve(this.#l), e.removeEventListener("scroll", this.#k), e.removeEventListener("slotchange", this.#A), e.closest(".region-frame")?.removeEventListener("focusout", this.#w), e.removeAttribute("tabindex"), e.removeAttribute("role"), e.removeAttribute("aria-label"), e.removeAttribute("data-axis"), e.removeAttribute("data-block-fade"), this.#p = !1, this.#h = !1;
	}
	#b() {
		let e = this.#c;
		if (e === null) return;
		let t = () => [
			this.overflowing,
			this.offStart,
			this.offEnd,
			this.fadeStart,
			this.fadeEnd,
			this.#p,
			this.offBlockEnd,
			this.fadeBlockEnd
		].join(), n = t(), r = this.#i(), i = r ? this.#x(e) : 0, a = r ? e.parentElement?.querySelector(".region-edge.block-end")?.getBoundingClientRect().height ?? 0 : 0, o = dr(e.scrollTop, e.scrollHeight, e.clientHeight, i, a);
		this.#p = r && o.overflowingBlock, this.#p ? e.setAttribute("data-axis", "both") : (e.removeAttribute("data-axis"), this.#h = !1);
		let s = lr(e.scrollLeft, e.scrollWidth, e.clientWidth), c = this.#e.shadowRoot?.activeElement === e;
		this.overflowing = s.overflowing || this.#p, this.offStart = s.offStart, this.offEnd = s.offEnd, this.fadeStart = s.offStart && !this.#d.start, this.fadeEnd = s.offEnd && !this.#d.end, this.offBlockEnd = this.#p && o.offBlockEnd, this.fadeBlockEnd = this.offBlockEnd && o.room && !this.#h, this.fadeBlockEnd ? e.setAttribute("data-block-fade", "end") : e.removeAttribute("data-block-fade");
		let l = `${String(e.clientWidth)}px ${String(e.clientHeight)}px`, u = `100% ${String(e.offsetHeight - e.clientHeight)}px`, d = this.#p ? `${String(e.offsetWidth - e.clientWidth)}px 100%, ${u}, ${l}, ${l}` : `100% ${String(e.clientHeight)}px, ${u}`;
		d !== this.#_ && (this.#_ = d, this.#o.cssRules[0].style.setProperty("mask-size", d)), this.#S(), c && !this.overflowing && this.#C(e), t() !== n && this.#e.requestUpdate();
	}
	#x(e) {
		let t = this.#a();
		return t === null ? 0 : t.getBoundingClientRect().bottom - e.getBoundingClientRect().top;
	}
	#S() {
		let e = this.#c;
		if (this.name = pr(this.#e.getAttribute("aria-label"), this.#u), e === null) return;
		let t = this.overflowing ? this.name : void 0;
		this.overflowing ? e.setAttribute("tabindex", "0") : e.removeAttribute("tabindex"), t === void 0 ? (e.removeAttribute("role"), e.removeAttribute("aria-label")) : (e.setAttribute("role", this.#n), e.setAttribute("aria-label", t));
	}
	#C(e) {
		let t = vr([...e.querySelectorAll("slot")]);
		if (t !== void 0) {
			t.focus();
			return;
		}
		let n = e.closest(".region-frame");
		n?.setAttribute("tabindex", "-1"), n?.focus();
	}
	#w = (e) => {
		e.currentTarget.removeAttribute("tabindex");
	};
	#T = (e) => {
		let t = e.composedPath()[0];
		if (t !== this.#c || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
		let n = {
			ArrowLeft: -1,
			ArrowRight: 1
		}[e.key], r = this.#p ? {
			ArrowUp: -1,
			ArrowDown: 1
		}[e.key] : void 0;
		n === void 0 ? r !== void 0 && (e.preventDefault(), t.scrollTo({
			top: t.scrollTop + r * this.#r,
			behavior: "instant"
		})) : (e.preventDefault(), t.scrollTo({
			left: t.scrollLeft + n * this.#r,
			behavior: "instant"
		}));
	};
	#E = (e) => {
		let t = this.#c, n = e.composedPath()[0];
		if (t === null || !(n instanceof Element) || n === t || !n.matches(":focus-visible") || !this.overflowing) return;
		let r = t.querySelector(".region-track"), i = t.parentElement?.querySelector(".region-edge"), a = r === null ? 0 : Number.parseFloat(getComputedStyle(r).paddingInlineStart), o = n.getBoundingClientRect(), s = t.getBoundingClientRect().left, c = ur({
			ring: {
				left: o.left - a,
				right: o.right + a
			},
			box: {
				left: s,
				right: s + t.clientWidth,
				scrollLeft: t.scrollLeft,
				scrollWidth: t.scrollWidth,
				clientWidth: t.clientWidth
			},
			fade: i?.getBoundingClientRect().width ?? 0,
			direction: getComputedStyle(t).direction === "rtl" ? "rtl" : "ltr"
		});
		t.scrollTo({
			left: c.scrollLeft,
			behavior: "instant"
		}), this.#d = {
			start: c.suppressStart,
			end: c.suppressEnd
		}, this.#f = t.scrollLeft, this.#i() && dr(t.scrollTop, t.scrollHeight, t.clientHeight, 0, 0).overflowingBlock && this.#D(t, n, e.composedPath(), a), this.#b();
	};
	#D(e, t, n, r) {
		let i = this.#a();
		if (i !== null && n.includes(i)) return;
		let a = i === null ? 0 : i.compareDocumentPosition(t), o = (a & Node.DOCUMENT_POSITION_PRECEDING) !== 0 && (a & Node.DOCUMENT_POSITION_CONTAINS) === 0, s = t.getBoundingClientRect(), c = e.getBoundingClientRect().top, l = fr({
			ring: {
				top: s.top - r,
				bottom: s.bottom + r
			},
			box: {
				top: c,
				bottom: c + e.clientHeight,
				scrollTop: e.scrollTop,
				scrollHeight: e.scrollHeight,
				clientHeight: e.clientHeight
			},
			pinnedEnd: this.#x(e),
			fade: e.parentElement?.querySelector(".region-edge.block-end")?.getBoundingClientRect().height ?? 0,
			before: o
		});
		e.scrollTo({
			top: l.scrollTop,
			behavior: "instant"
		}), this.#h = l.suppressEnd, this.#g = e.scrollTop;
	}
	#O = () => {
		this.#d = {
			start: !1,
			end: !1
		}, this.#h = !1, this.#b();
	};
	#k = () => {
		Math.abs((this.#c?.scrollLeft ?? 0) - this.#f) > 1 && (this.#d = {
			start: !1,
			end: !1
		}), Math.abs((this.#c?.scrollTop ?? 0) - this.#g) > 1 && (this.#h = !1), this.#b();
	};
	#A = () => {
		this.#b();
	};
};
// src/ocelle-code-block.ts
function br(e) {
	let t = e.trim();
	if (/\s/.test(t)) return null;
	let n = Array.from(t), r = n.lastIndexOf(":") + 1, i = n.slice(r), a = [];
	for (let e = 0; e < i.length; e += 4) a.push(i.slice(e, e + 4).join(""));
	return {
		prefix: n.slice(0, r).join(""),
		groups: a
	};
}
P("ocelle-code-block", class extends j {
	static properties = {
		overflow: {
			type: String,
			reflect: !0
		},
		label: { type: String },
		digest: {
			type: Boolean,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = [o`
      :host {
        display: block;
        max-inline-size: var(--ocelle-measure-reading);
      }

      :host([hidden]) {
        display: none;
      }

      .block {
        padding: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid transparent;
        border-radius: var(--ocelle-radius-2);
      }

      .block:focus-visible {
        outline-style: solid;
        outline-width: var(--ocelle-focus-width);
        outline-offset: var(--ocelle-focus-offset);
      }

      .code {
        margin: 0;
        min-block-size: 1lh;
        font-family: var(--ocelle-font-sans);
        font-variant-numeric: var(--ocelle-figures);
        font-size: var(--ocelle-font-size-md);
        line-height: var(--ocelle-line-height-relaxed);
        direction: ltr;
        unicode-bidi: isolate;
        text-align: left;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .region-track > .code {
        white-space: pre;
      }

      .digest > span:not(:last-child) {
        margin-inline-end: var(--ocelle-space-1);
      }

      .digest > .group {
        white-space: nowrap;
      }

      @media not (forced-colors: active) {
        .block {
          background-color: var(--ocelle-color-inset);
        }

        .block:focus-visible {
          outline-color: var(--ocelle-color-focus);
        }
      }

      @media (forced-colors: active) {
        .code {
          color: CanvasText;
        }

        .block {
          border-color: CanvasText;
        }

        .block:focus-visible {
          outline-color: Highlight;
        }
      }
    `, mr];
	#e = new yr(this, { box: () => this.renderRoot.querySelector(".region-box") });
	#t = new MutationObserver(() => {
		this.requestUpdate();
	});
	#n;
	#r;
	connectedCallback() {
		super.connectedCallback(), this.#t.observe(this, {
			childList: !0,
			characterData: !0,
			subtree: !0
		}), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#t.disconnect();
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	get #i() {
		return this.overflow?.trim().toLowerCase() === "scroll";
	}
	willUpdate() {
		let e = this.shadowRoot?.activeElement ?? null;
		this.#r = !this.#i && e !== null && e.closest(".region-frame") !== null;
	}
	#a(e) {
		let t = this.digest === !0 ? br(e) : null;
		if (t === null) return D`<pre class="code" part="code">${e}</pre>`;
		let n = [];
		t.prefix !== "" && n.push(D`<span class="prefix">${t.prefix}</span>`);
		for (let e of t.groups) n.push(D`<span class="group">${e}</span>`);
		return D`<pre class="code digest" part="code">${n.map((e, t) => t === 0 ? e : D`<wbr>${e}`)}</pre>`;
	}
	render() {
		let e = this.textContent, t = this.#a(e);
		return this.#i ? D`<div class="block" part="block"><div class="region-frame"><div class="region-box" data-fade=${B(this.#e.fadeAttribute)}><div class="region-track">${t}</div></div><div class="region-ring" aria-hidden="true"></div><div class="region-edge start" aria-hidden="true"></div><div class="region-edge end" aria-hidden="true"></div></div></div>` : D`<div class="block" part="block">${t}</div>`;
	}
	updated() {
		this.#e.setLabel(this.label);
		let e = this.renderRoot.querySelector(".region-box"), t = this.textContent;
		if (e !== null && (e !== this.#n?.box || t !== this.#n.text) && (this.#n = {
			box: e,
			text: t
		}, getComputedStyle(e).direction === "rtl" && e.scrollTo({
			left: -(e.scrollWidth - e.clientWidth),
			behavior: "instant"
		})), this.#r) {
			let e = this.renderRoot.querySelector(".block");
			e !== null && (e.tabIndex = -1, e.addEventListener("focusout", () => {
				e.removeAttribute("tabindex");
			}, { once: !0 }), e.focus());
		}
	}
});
// src/internals.ts
var xr = Symbol("internals");
function Sr(e) {
	let t = e.attachInternals();
	return Object.defineProperty(e, xr, { value: t }), t;
}
var Cr = Symbol("rowStates"), wr = class extends j {
	static properties = {
		value: {
			type: String,
			noAccessor: !0
		},
		status: {
			type: String,
			noAccessor: !0
		},
		copyLabel: {
			type: String,
			attribute: "copy-label"
		},
		grouped: { type: Boolean },
		compact: { type: Boolean }
	};
	static styles = [We, o`
      :host {
        display: block;
        font-family: var(--ocelle-font-sans);
        font-variant-numeric: var(--ocelle-figures);
        color: var(--ocelle-color-ink);
      }

      :host([hidden]) {
        display: none;
      }

      .field {
        display: flex;
        align-items: stretch;
        border: var(--ocelle-border-width) solid;
        border-radius: var(--ocelle-radius-2);
      }

      .field:has(> .reveal) {
        flex-wrap: wrap;
      }

      [part="value"] {
        flex: 1 1 auto;
        min-inline-size: 0;
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        border-start-start-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
        border-end-start-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .field:has(> .reveal) > [part="value"] {
        flex-basis: calc(2 * var(--ocelle-measure-cell));
      }

      .identifier {
        display: block;
        text-align: start;
      }

      .identifier > span {
        unicode-bidi: isolate;
      }

      .identifier > span:not(:last-child) {
        margin-inline-end: var(--ocelle-space-1);
      }

      .group {
        white-space: nowrap;
      }

      .full-identifier {
        position: absolute;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        opacity: 0;
        white-space: nowrap;
        user-select: none;
      }

      [part="copy-control"],
      .reveal {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        margin: 0;
        padding-block: 0;
        padding-inline: var(--ocelle-space-2);
        border: none;
        border-inline-start: var(--ocelle-border-width) solid;
        font: inherit;
        outline: none;
      }

      [part="copy-control"] {
        border-start-end-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
        border-end-end-radius: calc(var(--ocelle-radius-2) - var(--ocelle-border-width));
      }

      .reveal {
        flex-shrink: 1;
        max-inline-size: 100%;
        margin-inline-start: auto;
        overflow-wrap: anywhere;
      }

      .field:has(> .reveal) > [part="copy-control"]:focus-visible,
      .reveal:focus-visible {
        position: relative;
        z-index: 1;
      }

      [part="copy-control"]:focus-visible,
      .reveal:focus-visible,
      .field:focus-visible {
        outline: var(--ocelle-focus-width) solid;
        outline-offset: var(--ocelle-focus-offset);
      }

      .status {
        display: block;
        text-align: end;
      }

      .status:not(:empty) {
        margin-block-start: var(--ocelle-space-1);
      }

      @media not (forced-colors: active) {
        .field {
          border-color: var(--ocelle-color-control-border);
        }

        [part="value"] {
          background: var(--ocelle-color-inset);
        }

        [part="copy-control"],
        .reveal {
          border-inline-start-color: var(--ocelle-color-accent-strong);
          background: var(--ocelle-color-sheet);
          color: var(--ocelle-color-ink);
        }

        [part="copy-control"]:disabled {
          color: var(--ocelle-color-disabled-ink);
        }

        [part="copy-control"]:focus-visible,
        .reveal:focus-visible,
        .field:focus-visible {
          outline-color: var(--ocelle-color-focus);
        }
      }

      @media (forced-colors: active) {
        .field {
          border-color: ButtonBorder;
        }

        [part="copy-control"],
        .reveal {
          border-inline-start-color: ButtonBorder;
          color: ButtonText;
        }

        [part="copy-control"]:focus-visible,
        .reveal:focus-visible,
        .field:focus-visible {
          outline-color: Highlight;
        }
      }
    `];
	#e = Sr(this);
	#t = document.createTextNode("");
	#n = "";
	#r = "";
	#i;
	#a = null;
	constructor() {
		super(), Or(this.#e), this.copyLabel = "Copy", this.grouped = !1, this.compact = !1;
	}
	get value() {
		return this.#n;
	}
	set value(e) {
		e !== this.#n && (this.#n = e, this.#i = !1, this.hasUpdated && (this.status = ""), this.requestUpdate());
	}
	get status() {
		return this.#r;
	}
	set status(e) {
		this.#r = e;
		let t = this.#r.trim() === "" ? "" : this.#r;
		this.#t.data !== t && (this.#t.data = t);
	}
	attributeChangedCallback(e, t, n) {
		e === "value" ? this.value = n ?? "" : e === "status" ? this.status = n ?? "" : super.attributeChangedCallback(e, t, n);
	}
	firstUpdated() {
		this.renderRoot.querySelector(".status")?.append(this.#t);
	}
	willUpdate() {
		let e = this.shadowRoot?.activeElement ?? null;
		this.#a = e?.matches(".reveal") ? e : null;
	}
	updated() {
		let e = this.#a;
		if (e === null || e.isConnected) return;
		let t = this.renderRoot.querySelector("[part=\"copy-control\"]:enabled");
		if (t !== null) {
			t.focus();
			return;
		}
		let n = this.renderRoot.querySelector(".field");
		n !== null && (n.tabIndex = -1, n.focus());
	}
	#o = (e) => {
		e.currentTarget.removeAttribute("tabindex");
	};
	#s = () => {
		let e = this.#n;
		this.status = "", requestAnimationFrame(() => {
			setTimeout(() => {
				this.isConnected && this.dispatchEvent(new CustomEvent("ocelle-copy-field-request", {
					bubbles: !0,
					composed: !0,
					detail: { text: e }
				}));
			}, 0);
		});
	};
	#c = () => {
		this.#i = !this.#i, this.requestUpdate();
	};
	render() {
		let e = Dr(this.copyLabel, "Copy"), t = this.grouped ? Tr(this.#n) : null, n = this.compact && t !== null && t.groups.length >= 3, r = n && !this.#i, i = t === null ? this.#n : Er(t, r), a = n ? D`<button class="reveal" type="button" aria-expanded=${this.#i} aria-controls="identifier" @click=${this.#c}>${this.#i ? "Show less" : "Show full identifier"}</button>` : A;
		return D`<div class="field" @blur=${this.#o}><span id="identifier" part="value">${i}</span>${a}<button part="copy-control" type="button" aria-label=${e} ?disabled=${this.#n === ""} @click=${this.#s}><span class="icon-row"><span class="icon-slot"><ocelle-icon name="copy"></ocelle-icon></span></span></button></div><span class="status" role="status" aria-live="polite"></span>`;
	}
};
function Tr(e) {
	let t = e.trim();
	if (/\s/.test(t)) return null;
	let n = t.lastIndexOf(":") + 1, r = Array.from(t.slice(n)), i = [];
	for (let e = 0; e < r.length; e += 4) i.push(r.slice(e, e + 4).join(""));
	return {
		text: t,
		prefix: t.slice(0, n),
		groups: i
	};
}
function Er({ text: e, prefix: t, groups: n }, r) {
	let i = r ? [
		n[0],
		"…",
		n.at(-1)
	] : n, a = t === "" ? A : D`<span>${t}</span>`, o = i.map((e, n) => D`${t !== "" || n > 0 ? D`<wbr>` : A}<span class="group">${e}</span>`);
	return D`${r ? D`<bdi class="full-identifier" dir="ltr">${e}</bdi>` : A}<bdi class="identifier" dir="ltr" aria-hidden=${r ? "true" : A}>${a}${o}</bdi>`;
}
function Dr(e, t) {
	let n = typeof e == "string" ? e.trim() : "";
	return n === "" ? t : n;
}
function Or(e) {
	e.role = "group";
}
P("ocelle-copy-field", wr);
// src/ocelle-data-table.ts
function kr(e) {
	let t = e?.querySelector(":scope > caption");
	if (t == null || t.hasAttribute("hidden") || t.getAttribute("aria-hidden") === "true") return;
	let n = [], r = (e) => {
		for (let t of e.childNodes) t instanceof Text ? n.push(t.data) : t instanceof Element && !t.hasAttribute("hidden") && t.getAttribute("aria-hidden") !== "true" && (t.localName === "img" ? n.push(t.getAttribute("alt") ?? "") : r(t));
	};
	r(t);
	let i = n.join("").replace(/\s+/g, " ").trim();
	return i === "" ? void 0 : i;
}
P("ocelle-data-table", class extends j {
	static properties = {
		label: { type: String },
		wrap: {
			type: String,
			reflect: !0
		},
		stickyHeader: {
			type: Boolean,
			reflect: !0,
			attribute: "sticky-header"
		},
		striped: {
			type: Boolean,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = [o`
      :host {
        display: block;
        min-inline-size: 0;
      }

      :host([hidden]) {
        display: none;
      }

      :host .region-track {
        inline-size: fit-content;
      }

      :host .box-size {
        block-size: 0;
      }

      :host([sticky-header]) {
        display: flex;
        flex-direction: column;
      }

      :host([sticky-header]) .region-frame {
        display: flex;
        flex-direction: column;
        min-block-size: 0;
      }

      :host([sticky-header]) .region-box {
        min-block-size: 0;
      }
    `, mr];
	#e = new yr(this, {
		box: () => this.renderRoot.querySelector(".region-box"),
		blockAxis: () => this.stickyHeader === !0,
		blockStartBox: () => this.#c()?.querySelector(":scope > thead") ?? null
	});
	#t = new CSSStyleSheet();
	#n = new MutationObserver(() => {
		this.#l(), this.requestUpdate();
	});
	#r = new ResizeObserver((e) => {
		let t = e.at(-1)?.contentBoxSize[0]?.inlineSize ?? 0;
		t !== 0 && (this.#i = t, this.#d());
	});
	#i;
	#a = 0;
	#o = !1;
	#s = null;
	constructor() {
		super(), this.#t.replaceSync(".region-track {}");
	}
	connectedCallback() {
		super.connectedCallback();
		let e = this.renderRoot;
		e.adoptedStyleSheets.includes(this.#t) || (e.adoptedStyleSheets = [...e.adoptedStyleSheets, this.#t]), this.#n.observe(this, {
			childList: !0,
			subtree: !0,
			characterData: !0,
			attributes: !0,
			attributeFilter: [
				"hidden",
				"aria-hidden",
				"alt"
			]
		});
		let t = e.querySelector(".box-size");
		t !== null && this.#r.observe(t), this.#l(), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#n.disconnect(), this.#r.disconnect(), cancelAnimationFrame(this.#a), this.#a = 0;
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), e === "aria-label" && this.requestUpdate();
	}
	createRenderRoot() {
		let e = this.attachShadow({
			mode: "open",
			slotAssignment: "manual"
		});
		return s(e, this.constructor.elementStyles), e;
	}
	#c() {
		return [...this.children].find((e) => e.localName === "table");
	}
	render() {
		return D`<div class="region-frame">
        <div class="region-box" data-fade=${B(this.#e.fadeAttribute)}>
          <div class="region-track"><slot></slot></div>
        </div>
        <div class="region-ring" aria-hidden="true"></div>
        <div class="region-edge start" aria-hidden="true"></div>
        <div class="region-edge end" aria-hidden="true"></div>
        <div class="region-edge block-end" aria-hidden="true"></div>
      </div>
      <div class="box-size" aria-hidden="true"></div>`;
	}
	firstUpdated() {
		let e = this.renderRoot.querySelector(".box-size");
		e !== null && this.#r.observe(e);
	}
	#l() {
		let e = this.#c(), t = this.renderRoot.querySelector("slot");
		t !== null && t.assignedNodes()[0] !== e && t.assign(...e === void 0 ? [] : [e]);
	}
	updated() {
		this.#l();
		let e = this.label?.trim() ?? "";
		this.#e.setLabel(e === "" ? kr(this.#c()) : e);
		let t = this.#e.fadeAttribute, n = t === "end" || t === "both", r = this.renderRoot.querySelector(".region-box")?.getAttribute("data-axis") ?? null, i = n !== this.#o, a = r !== this.#s;
		(i || a) && this.#a === 0 && (this.#a = requestAnimationFrame(() => {
			this.#a = 0, this.#u();
		}));
	}
	#u() {
		let e = this.renderRoot.querySelector(".region-box"), t = e?.getAttribute("data-fade") ?? null, n = t === "end" || t === "both", r = this.#t.cssRules[0].style;
		if (n) {
			let e = this.renderRoot.querySelector(".region-edge.end")?.getBoundingClientRect().width ?? 0;
			r.setProperty("--data-table-end-fade", `${String(e)}px`);
		} else r.removeProperty("--data-table-end-fade");
		this.#o = n, this.#s = e?.getAttribute("data-axis") ?? null, this.#d();
	}
	#d() {
		if (this.#i === void 0) return;
		let e = this.renderRoot.querySelector(".region-box"), t = this.stickyHeader === !0 && e !== null ? e.offsetWidth - e.clientWidth : 0, n = `${String(this.#i - t)}px`, r = this.#t.cssRules[0].style;
		r.getPropertyValue("--data-table-box-size") !== n && r.setProperty("--data-table-box-size", n);
	}
}), P("ocelle-dialog", class extends $t {
	static styles = [$t.styles, o`
      :host {
        --ocelle-dialog-inline-size: var(--ocelle-measure-reading);
      }

      [part="panel"] {
        inline-size: var(--ocelle-dialog-inline-size);
        border-radius: var(--ocelle-radius-2);
      }
    `];
	eventPrefix = "ocelle-dialog";
});
// src/ocelle-disclosure.ts
var Ar = [
	"aria-label",
	"aria-labelledby",
	"aria-describedby",
	"title"
], jr = "aria-expanded";
P("ocelle-disclosure", class extends j {
	static properties = { open: {
		type: Boolean,
		reflect: !0
	} };
	static get observedAttributes() {
		return [
			...super.observedAttributes,
			...Re.observed(Ar),
			jr
		];
	}
	static styles = [
		o`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none;
      }

      summary.control {
        list-style: none;
        box-sizing: border-box;
        padding-block: var(--ocelle-space-1);
        padding-inline: var(--ocelle-space-1);
        border-radius: var(--ocelle-radius-2);
        font-size: var(--ocelle-font-size-md);
        font-weight: var(--ocelle-font-weight-medium);
        line-height: var(--ocelle-line-height-normal);
        cursor: pointer;
      }

      summary::-webkit-details-marker {
        display: none;
      }

      .label {
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .icon-slot .chevron {
        inline-size: var(--ocelle-icon-size);
        block-size: var(--ocelle-icon-size);
        flex: none;
        margin-inline-end: var(--ocelle-space-2);
      }

      .panel {
        padding-block-start: var(--ocelle-space-2);
        padding-inline-start: calc(var(--ocelle-icon-size) + var(--ocelle-space-2) + var(--ocelle-space-1));
      }

      @media not (forced-colors: active) {
        summary.control {
          color: var(--ocelle-color-ink);
        }

        summary.control:hover {
          background-color: var(--ocelle-color-hover-bg);
        }
      }

      @media (forced-colors: active) {
        summary.control {
          color: CanvasText;
          background-color: Canvas;
        }
      }
    `,
		Ve,
		We
	];
	#e = new Re(this, Ar, () => {
		this.#u(), this.requestUpdate();
	});
	#t = [];
	#n = [];
	#r = this.attachInternals();
	#i;
	#a;
	#o = !1;
	#s;
	attributeChangedCallback(e, t, n) {
		e === jr ? this.#c(n) : (this.#e.handle(e, n), super.attributeChangedCallback(e, t, n));
	}
	#c(e) {
		this.#o ? this.#l(e) : e !== null && (this.#s = e), this.removeAttribute(jr);
	}
	#l(e) {
		e === "true" ? this.open = !0 : e === "false" && (this.open = !1);
	}
	connectedCallback() {
		this.#e.connected(), this.#o = !0, this.#l(this.#s), this.#s = void 0, this.#u(), this.requestUpdate(), super.connectedCallback();
	}
	#u() {
		this.#t = ze(this, this.#e.get("aria-labelledby")), this.#n = ze(this, this.#e.get("aria-describedby"));
	}
	#d() {
		return this.renderRoot?.querySelector("summary") ?? null;
	}
	click() {
		this.#d()?.click();
	}
	focus(e) {
		this.#d()?.focus(e);
	}
	async #f(e) {
		let t = e.currentTarget;
		this.open = t.open, await this.updateComplete;
		let n = t.open;
		n !== this.#i && (this.#i = n, this.dispatchEvent(new CustomEvent("ocelle-disclosure-toggle", {
			bubbles: !0,
			composed: !0,
			cancelable: !1,
			detail: { open: n }
		})));
	}
	willUpdate(e) {
		let t = this.getRootNode().activeElement;
		this.#a = e.get("open") === !0 && this.contains(t);
	}
	render() {
		let e = this.open === !0;
		return D`<details part="details" ?open=${e} @toggle=${this.#f}><summary class="control" part="summary" aria-label=${this.#e.get("aria-label") ?? A} title=${this.#e.get("title") ?? A}><span class="icon-row"><span class="icon-slot" aria-hidden="true"><slot name="icon"><ocelle-icon class="chevron" name=${e ? "chevron-down" : "chevron-end"}></ocelle-icon></slot></span><span class="label"><slot name="summary"></slot></span></span></summary><div class="panel" part="panel"><slot></slot></div></details>`;
	}
	updated() {
		let e = this.#d(), t = this.renderRoot.querySelector(".label");
		e !== null && (e.ariaLabelledByElements = this.#t.length > 0 ? this.#t : this.#e.get("aria-label") !== void 0 || t === null ? null : [t], e.ariaDescribedByElements = this.#n);
		let n = this.open === !0;
		n ? this.#r.states.add("open") : this.#r.states.delete("open"), this.#i ??= n, this.#a === !0 && e?.focus();
	}
});
// src/ocelle-empty-state.ts
var Mr = [
	"visual",
	"eyebrow",
	"heading",
	"text",
	"actions"
], Nr = /^[\t\n\f\r ]*$/;
function Pr(e) {
	return e instanceof Element ? getComputedStyle(e).display !== "none" : !Nr.test(e.data);
}
P("ocelle-empty-state", class extends j {
	static properties = { variant: {
		type: String,
		reflect: !0
	} };
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding-block: var(--ocelle-space-6);
    }

    :host([variant="panel"]) .stack {
      padding-block: var(--ocelle-space-10);
    }

    .stack > .absent {
      display: none;
    }

    .visual {
      display: flex;
      flex-direction: column;
      align-items: center;
      align-self: stretch;
      margin-block-end: var(--ocelle-space-3);
    }

    .eyebrow {
      margin-block-end: var(--ocelle-space-2);
    }

    .eyebrow.before-heading {
      margin-block-end: var(--ocelle-space-1);
    }

    .heading {
      margin-block-end: var(--ocelle-space-2);
    }

    .text {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-2);
      max-inline-size: var(--ocelle-measure-reading);
      font-size: var(--ocelle-font-size-md);
      margin-block-end: var(--ocelle-space-4);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--ocelle-space-2);
    }

    :host([variant="panel"]) .visual {
      margin-block-end: var(--ocelle-space-5);
    }

    :host([variant="panel"]) .eyebrow {
      margin-block-end: var(--ocelle-space-3);
    }

    :host([variant="panel"]) .eyebrow.before-heading {
      margin-block-end: var(--ocelle-space-2);
    }

    :host([variant="panel"]) .heading {
      margin-block-end: var(--ocelle-space-3);
    }

    :host([variant="panel"]) .text {
      margin-block-end: var(--ocelle-space-6);
    }

    .stack > .last,
    :host([variant="panel"]) .stack > .last {
      margin-block-end: 0;
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      font-size: var(--ocelle-font-size-lg);
      font-weight: var(--ocelle-font-weight-strong);
    }

    :host([variant="panel"]) ::slotted([slot="heading"]) {
      font-weight: var(--ocelle-font-weight-medium);
    }

    ::slotted([slot="eyebrow"]) {
      margin: 0;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      text-transform: uppercase;
    }

    ::slotted(:not([slot])) {
      margin-block: 0;
    }

    ::slotted(ocelle-progress) {
      inline-size: 100%;
      max-inline-size: var(--ocelle-measure-reading);
    }

    @media not (forced-colors: active) {
      ::slotted([slot="heading"]) {
        color: var(--ocelle-color-ink);
      }

      ::slotted([slot="eyebrow"]) {
        color: var(--ocelle-color-ink-muted);
      }

      .text {
        color: var(--ocelle-color-ink-muted);
      }
    }
  `;
	#e = {
		visual: !1,
		eyebrow: !1,
		heading: !1,
		text: !1,
		actions: !1
	};
	#t = new MutationObserver(() => {
		this.#r();
	});
	connectedCallback() {
		super.connectedCallback(), this.#r();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#t.disconnect();
	}
	#n() {
		return Mr.flatMap((e) => {
			let t = this.renderRoot.querySelector(`.${e} > slot`);
			return t === null ? [] : [[e, t]];
		});
	}
	#r() {
		let e = this.#n();
		this.#t.disconnect();
		for (let [, t] of e) for (let e of t.assignedNodes()) e instanceof Element ? this.#t.observe(e, {
			attributes: !0,
			attributeFilter: ["hidden"]
		}) : this.#t.observe(e, { characterData: !0 });
		let t = { ...this.#e };
		for (let [n, r] of e) t[n] = r.assignedNodes().some(Pr);
		this.#e = t, this.requestUpdate();
	}
	#i = () => {
		this.#r();
	};
	#a(e, t, n = "") {
		let r = [e];
		return this.#e[e] || r.push("absent"), e === t && r.push("last"), `${r.join(" ")}${n}`;
	}
	render() {
		let e = Mr.filter((e) => this.#e[e]).at(-1);
		return D`<div part="body" class="stack">
      <div class=${this.#a("visual", e)}><slot name="visual" @slotchange=${this.#i}></slot></div>
      <div class=${this.#a("eyebrow", e, this.#e.heading ? " before-heading" : "")}><slot name="eyebrow" @slotchange=${this.#i}></slot></div>
      <div class=${this.#a("heading", e)}><slot name="heading" @slotchange=${this.#i}></slot></div>
      <div class=${this.#a("text", e)}><slot @slotchange=${this.#i}></slot></div>
      <div class=${this.#a("actions", e)}><slot name="actions" @slotchange=${this.#i}></slot></div>
    </div>`;
	}
});
// src/timeline-time.ts
function Fr(e) {
	for (let t of e.children) if (!(t.getAttribute("slot") !== "time" || t.hasAttribute("hidden") || t.getAttribute("aria-hidden") === "true") && t.textContent.trim() !== "") return !0;
	return !1;
}
function Ir(e) {
	return Fr(e) || (e.getAttribute("time") ?? "").trim() !== "";
}
P("ocelle-timeline-event", class extends j {
	static properties = {
		time: {
			type: String,
			reflect: !0
		},
		wrap: {
			type: String,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="time"] {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-normal);
    }

    slot[name="time"]::slotted(*) {
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-normal);
    }

    slot[name="time"]::slotted([hidden]),
    slot[name="time"]::slotted([aria-hidden="true"]) {
      display: none;
    }

    [part="content"] {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      font-weight: var(--ocelle-font-weight-regular);
      line-height: var(--ocelle-line-height-normal);
    }

    :host([wrap="anywhere"]) [part="content"] {
      overflow-wrap: anywhere;
    }

    @media not (forced-colors: active) {
      [part="time"],
      slot[name="time"]::slotted(*) {
        color: var(--ocelle-color-ink-muted);
      }

      [part="content"] {
        color: var(--ocelle-color-ink);
      }
    }

    @media (forced-colors: active) {
      [part="time"],
      [part="content"],
      slot[name="time"]::slotted(*) {
        color: CanvasText;
      }
    }
  `;
	#e = !1;
	#t = new MutationObserver(() => {
		this.#n();
	});
	#n() {
		Fr(this) !== this.#e && this.requestUpdate();
	}
	connectedCallback() {
		super.connectedCallback(), this.#t.observe(this, {
			childList: !0,
			characterData: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: [
				"slot",
				"hidden",
				"aria-hidden"
			]
		}), this.#n();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#t.disconnect();
	}
	render() {
		this.#e = Fr(this);
		let e = this.#e || (this.time ?? "").trim() !== "", t = this.#e ? D`<slot name="time"></slot>` : this.time;
		return D`${e ? D`<span part="time">${t}</span>` : A}<span part="content"><slot></slot></span>`;
	}
});
// src/ocelle-event-timeline.ts
function Lr(e) {
	return e.localName === "ocelle-timeline-event" && !e.hasAttribute("hidden") && e.getAttribute("aria-hidden") !== "true";
}
P("ocelle-event-timeline", class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		slotAssignment: "manual"
	};
	static properties = { label: { type: String } };
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    ol {
      display: grid;
      row-gap: var(--ocelle-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      position: relative;
      display: grid;
      grid-template-columns: var(--ocelle-size-dot) minmax(0, 1fr);
      column-gap: var(--ocelle-space-3);
      align-items: start;
    }

    ::slotted(*) {
      min-inline-size: 0;
    }

    .marker-line {
      display: flex;
      align-items: center;
      block-size: 1lh;
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
    }

    li.has-time .marker-line {
      font-size: var(--ocelle-font-size-xs);
    }

    .marker {
      box-sizing: border-box;
      inline-size: var(--ocelle-size-dot);
      block-size: var(--ocelle-size-dot);
      border-block-start: var(--ocelle-size-dot) solid var(--ocelle-color-ink-muted);
      border-radius: 50%;
    }

    .connector {
      position: absolute;
      inset-block-start: calc((var(--ocelle-font-size-sm) * var(--ocelle-line-height-normal) + var(--ocelle-size-dot)) / 2 + var(--ocelle-space-1));
      inset-block-end: calc(var(--ocelle-space-1) - var(--ocelle-space-3) - (var(--ocelle-font-size-sm) * var(--ocelle-line-height-normal) - var(--ocelle-size-dot)) / 2);
      inset-inline-start: calc((var(--ocelle-size-dot) - var(--ocelle-border-width)) / 2);
      inline-size: 0;
      border-inline-start: var(--ocelle-border-width) solid var(--ocelle-color-rule-strong);
    }

    li.has-time .connector {
      inset-block-start: calc((var(--ocelle-font-size-xs) * var(--ocelle-line-height-normal) + var(--ocelle-size-dot)) / 2 + var(--ocelle-space-1));
    }

    li.next-has-time .connector {
      inset-block-end: calc(var(--ocelle-space-1) - var(--ocelle-space-3) - (var(--ocelle-font-size-xs) * var(--ocelle-line-height-normal) - var(--ocelle-size-dot)) / 2);
    }

    @media (forced-colors: active) {
      .marker,
      .connector {
        border-color: CanvasText;
      }
    }
  `;
	#e = new MutationObserver(() => {
		this.requestUpdate();
	});
	connectedCallback() {
		super.connectedCallback(), this.#e.observe(this, {
			childList: !0,
			characterData: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: [
				"hidden",
				"aria-hidden",
				"time",
				"slot"
			]
		}), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#e.disconnect();
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), e === "aria-label" && this.requestUpdate();
	}
	#t() {
		return [...this.children].filter(Lr);
	}
	render() {
		let e = this.#t();
		if (e.length === 0) return A;
		let t = pr(this.getAttribute("aria-label"), this.label), n = e.map((t, n) => {
			let r = e[n + 1];
			return D`<li role="listitem" class=${I({
				"has-time": Ir(t),
				"next-has-time": r !== void 0 && Ir(r)
			})}><span class="marker-line" aria-hidden="true"><span class="marker"></span></span>${r === void 0 ? A : D`<span class="connector" aria-hidden="true"></span>`}<slot></slot></li>`;
		});
		return D`<ol part="list" role="list" aria-label=${B(t)}>${n}</ol>`;
	}
	updated() {
		let e = this.renderRoot.querySelectorAll("li > slot");
		this.#t().forEach((t, n) => {
			e[n]?.assign(t);
		});
	}
}), P("ocelle-evidence-step", class extends j {
	static properties = {
		variant: {
			type: String,
			reflect: !0
		},
		wrap: {
			type: String,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="content"] {
      display: block;
    }

    :host([wrap="anywhere"]) [part="content"] {
      overflow-wrap: anywhere;
    }
  `;
	render() {
		return D`<span part="content"><slot></slot></span>`;
	}
});
// src/ocelle-evidence-chain.ts
function Rr(e) {
	return e.localName === "ocelle-evidence-step" && !e.hasAttribute("hidden") && e.getAttribute("aria-hidden") !== "true";
}
P("ocelle-evidence-chain", class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		slotAssignment: "manual"
	};
	static properties = { label: { type: String } };
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      row-gap: var(--ocelle-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      position: relative;
      display: flex;
      align-items: flex-start;
      column-gap: var(--ocelle-space-2);
      box-sizing: border-box;
      min-inline-size: 0;
      max-inline-size: 100%;
      min-block-size: var(--ocelle-size-step);
      padding-inline-end: var(--ocelle-space-5);
    }

    li.chip {
      align-items: center;
    }

    .marker {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      inline-size: var(--ocelle-size-step);
      block-size: var(--ocelle-size-step);
      border: var(--ocelle-ring-step) solid var(--ocelle-color-ink-muted);
      border-radius: 50%;
      color: var(--ocelle-color-ink-muted);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-tight);
    }

    .connector {
      position: absolute;
      inset-block-start: calc(var(--ocelle-size-step) / 2 - var(--ocelle-border-width) / 2);
      inset-inline-end: var(--ocelle-space-1);
      inline-size: calc(var(--ocelle-space-5) - 2 * var(--ocelle-space-1));
      block-size: 0;
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule-strong);
    }

    li[data-line-end] > .connector {
      display: none;
    }

    ::slotted(*) {
      min-inline-size: 0;
      font-family: var(--ocelle-font-sans);
    }

    ::slotted(ocelle-evidence-step:not([variant="chip"])) {
      margin-block-start: calc((var(--ocelle-size-step) - 1lh) / 2);
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
    }

    ::slotted(ocelle-evidence-step[variant="chip"]) {
      box-sizing: border-box;
      padding-block: 0;
      padding-inline: var(--ocelle-space-2);
      border: var(--ocelle-ring-step) solid;
      border-radius: var(--ocelle-radius-2);
      font-size: var(--ocelle-font-size-xs);
      line-height: var(--ocelle-line-height-normal);
    }

    @media not (forced-colors: active) {
      ::slotted(ocelle-evidence-step) {
        color: var(--ocelle-color-ink);
      }

      ::slotted(ocelle-evidence-step[variant="chip"]) {
        border-color: var(--ocelle-color-ink-muted);
      }
    }

    @media (forced-colors: active) {
      .marker,
      .connector {
        border-color: CanvasText;
      }

      .marker,
      ::slotted(ocelle-evidence-step) {
        color: CanvasText;
      }

      ::slotted(ocelle-evidence-step[variant="chip"]) {
        border-color: CanvasText;
      }
    }
  `;
	#e = new MutationObserver(() => {
		this.requestUpdate();
	});
	#t = new ResizeObserver(() => {
		this.#r();
	});
	connectedCallback() {
		super.connectedCallback(), this.#e.observe(this, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: [
				"hidden",
				"aria-hidden",
				"variant"
			]
		}), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#e.disconnect();
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), e === "aria-label" && this.requestUpdate();
	}
	#n() {
		return [...this.children].filter(Rr);
	}
	#r() {
		let e = [...this.renderRoot.querySelectorAll("ol > li")].map((e) => [e, e.getBoundingClientRect().top]);
		e.forEach(([t, n], r) => {
			let i = e[r + 1];
			t.toggleAttribute("data-line-end", i?.[1] !== n);
		});
	}
	render() {
		let e = this.#n();
		if (e.length === 0) return A;
		let t = pr(this.getAttribute("aria-label"), this.label), n = e.map((e, t) => {
			let n = e.getAttribute("variant") === "chip", r = n ? A : D`<span class="marker" aria-hidden="true">${t + 1}</span>`;
			return D`<li role="listitem" class=${B(n ? "chip" : void 0)}>${r}<span class="connector" aria-hidden="true"></span><slot></slot></li>`;
		});
		return D`<ol part="list" role="list" aria-label=${B(t)}>${n}</ol>`;
	}
	updated() {
		let e = this.renderRoot.querySelectorAll("li > slot");
		this.#n().forEach((t, n) => {
			e[n]?.assign(t);
		});
		let t = this.renderRoot.querySelector("ol");
		if (t !== null) {
			this.#t.observe(t);
			for (let e of t.children) this.#t.observe(e);
		}
	}
}), P("ocelle-fact", class extends j {
	static properties = {
		label: {
			type: String,
			reflect: !0
		},
		wrap: {
			type: String,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    :host([wrap="anywhere"]) slot {
      overflow-wrap: anywhere;
    }

    [part="label"] {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      font-weight: var(--ocelle-font-weight-medium);
    }

    .value {
      display: block;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-facts-value-size, var(--ocelle-font-size-fact));
      font-weight: var(--ocelle-font-weight-regular);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-facts-value-line-height, var(--ocelle-line-height-normal));
    }

    @media not (forced-colors: active) {
      [part="label"] {
        color: var(--ocelle-color-ink-muted);
      }

      .value {
        color: var(--ocelle-color-ink);
      }
    }
  `;
	#e = !1;
	connectedCallback() {
		super.connectedCallback(), this.#e = this.parentElement?.localName === "ocelle-facts", this.requestUpdate();
	}
	render() {
		return this.#e ? D`<slot></slot>` : D`<span part="label">${this.label ?? ""}</span><slot class="value"></slot>`;
	}
});
// src/ocelle-facts.ts
function zr(e) {
	return e.localName === "ocelle-fact" && !e.hasAttribute("hidden") && e.getAttribute("aria-hidden") !== "true";
}
function Br(e) {
	return D`<dt part="label" lang=${B(e.getAttribute("lang") ?? void 0)} dir=${B(e.getAttribute("dir") ?? void 0)}>${e.getAttribute("label") ?? ""}</dt>`;
}
P("ocelle-facts", class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		slotAssignment: "manual"
	};
	static properties = {
		density: {
			type: String,
			reflect: !0
		},
		layout: {
			type: String,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: block;
      position: relative;
    }

    :host([hidden]) {
      display: none;
    }

    dl {
      display: grid;
      grid-template-columns: fit-content(50%) minmax(0, 1fr);
      column-gap: var(--ocelle-space-4);
      row-gap: var(--ocelle-space-3);
      margin: 0;
      font-family: var(--ocelle-font-sans);
    }

    :host([density="compact"]) dl {
      row-gap: var(--ocelle-space-1);
    }

    dt {
      margin: 0;
      min-inline-size: 0;
      font-size: var(--ocelle-font-size-sm);
      font-weight: var(--ocelle-font-weight-medium);
    }

    dd {
      margin: 0;
      min-inline-size: 0;
      font-size: var(--ocelle-facts-value-size, var(--ocelle-font-size-fact));
      font-weight: var(--ocelle-font-weight-regular);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-facts-value-line-height, var(--ocelle-line-height-normal));
    }

    dl.stacked {
      grid-template-columns: minmax(0, 1fr);
      row-gap: var(--ocelle-space-1);
    }

    dl.stacked dd:not(:last-child) {
      margin-block-end: calc(var(--ocelle-space-3) - var(--ocelle-space-1));
    }

    :host([density="compact"]) dl.stacked dd:not(:last-child) {
      margin-block-end: 0;
    }

    :host([layout="grid"]) dl {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    }

    :host([layout="grid"]) dl.cols-2 {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }

    :host([layout="grid"]) dl.cols-1 {
      grid-template-columns: minmax(0, 1fr);
    }

    .item {
      min-inline-size: 0;
    }

    .item dt {
      margin-block-end: var(--ocelle-space-1);
    }

    .probes {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 0;
      inline-size: 0;
      block-size: 0;
      overflow: visible;
      visibility: hidden;
    }

    .probe {
      position: absolute;
      block-size: 0;
      inline-size: var(--ocelle-facts-stack-below, calc(var(--ocelle-space-10) * 6));
    }

    .probe.default {
      inline-size: calc(var(--ocelle-space-10) * 6);
    }

    @media not (forced-colors: active) {
      dt {
        color: var(--ocelle-color-ink-muted);
      }

      dd {
        color: var(--ocelle-color-ink);
      }
    }

    @media (forced-colors: active) {
      dt,
      dd {
        color: CanvasText;
      }
    }
  `;
	#e = new MutationObserver((e) => {
		this.#a(e);
	});
	#t = 0;
	#n = new ResizeObserver(() => {
		this.#t === 0 && (this.#t = requestAnimationFrame(() => {
			this.#t = 0, this.#l();
		}));
	});
	#r = /* @__PURE__ */ new WeakSet();
	#i = () => {
		this.#l();
	};
	connectedCallback() {
		super.connectedCallback(), this.#e.observe(this, {
			childList: !0,
			subtree: !0,
			characterData: !0,
			attributes: !0,
			attributeFilter: [
				"label",
				"hidden",
				"aria-hidden",
				"lang",
				"dir"
			]
		}), this.#n.observe(this), window.addEventListener("resize", this.#i), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#e.disconnect(), this.#n.disconnect();
		for (let e of this.renderRoot.querySelectorAll(".probe")) this.#r.delete(e);
		cancelAnimationFrame(this.#t), this.#t = 0, window.removeEventListener("resize", this.#i);
	}
	#a(e) {
		let t = !1, n = !1;
		for (let r of e) (r.type === "attributes" ? r.target.parentElement === this : r.target === this) ? t = !0 : n = !0;
		t ? this.requestUpdate() : n && this.#l();
	}
	#o() {
		return [...this.children].filter(zr);
	}
	render() {
		let e = this.#o();
		return e.length === 0 ? A : D`<dl part="list">${this.layout === "grid" ? e.map((e) => D`<div class="item">${Br(e)}<dd part="value"><slot></slot></dd></div>`) : e.map((e) => D`${Br(e)}<dd part="value"><slot></slot></dd>`)}</dl><div class="probes" aria-hidden="true"><div class="probe"></div><div class="probe default"></div></div>`;
	}
	updated() {
		let e = this.renderRoot.querySelectorAll("dd > slot");
		this.#o().forEach((t, n) => {
			e[n]?.assign(t);
		});
		for (let e of this.renderRoot.querySelectorAll(".probe")) this.#r.has(e) || (this.#r.add(e), this.#n.observe(e));
		this.#l();
	}
	#s() {
		let [e, t] = [...this.renderRoot.querySelectorAll(".probe")].map((e) => e.getBoundingClientRect().width);
		return e !== void 0 && e > 0 && Number.isFinite(e) ? e : t ?? 0;
	}
	#c() {
		let e = getComputedStyle(this), t = [
			"padding-left",
			"padding-right",
			"border-left-width",
			"border-right-width"
		].reduce((t, n) => t + Number.parseFloat(e.getPropertyValue(n)), 0);
		return this.getBoundingClientRect().width - t;
	}
	#l() {
		let e = this.renderRoot.querySelector("dl");
		if (e === null) return;
		let t = e.classList;
		if (this.layout === "grid") {
			t.remove("stacked", "cols-2", "cols-1");
			let e = this.#c(), n = this.#s();
			t.toggle("cols-1", e < n), t.toggle("cols-2", e < 2 * n);
		} else t.remove("cols-2", "cols-1"), this.layout === "columns" || this.layout === "stacked" ? t.toggle("stacked", this.layout === "stacked") : (t.remove("stacked"), t.toggle("stacked", this.#c() < this.#s()));
	}
});
// ../../node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directive-helpers.js
var { I: Vr } = Me, Hr = (e) => e, Ur = (e) => e.strings === void 0, Wr = () => document.createComment(""), Gr = (e, t, n) => {
	let r = e._$AA.parentNode, i = t === void 0 ? e._$AB : t._$AA;
	if (n === void 0) n = new Vr(r.insertBefore(Wr(), i), r.insertBefore(Wr(), i), e, e.options);
	else {
		let t = n._$AB.nextSibling, a = n._$AM, o = a !== e;
		if (o) {
			let t;
			n._$AQ?.(e), n._$AM = e, n._$AP !== void 0 && (t = e._$AU) !== a._$AU && n._$AP(t);
		}
		if (t !== i || o) {
			let e = n._$AA;
			for (; e !== t;) {
				let t = Hr(e).nextSibling;
				Hr(r).insertBefore(e, i), e = t;
			}
		}
	}
	return n;
}, Kr = (e, t, n = e) => (e._$AI(t, n), e), qr = {}, Jr = (e, t = qr) => e._$AH = t, Yr = (e) => e._$AH, Xr = (e) => {
	e._$AR(), e._$AA.remove();
}, Zr = mt(class extends ht {
	constructor(e) {
		if (super(e), e.type !== pt.PROPERTY && e.type !== pt.ATTRIBUTE && e.type !== pt.BOOLEAN_ATTRIBUTE) throw Error("The `live` directive is not allowed on child or event bindings");
		if (!Ur(e)) throw Error("`live` bindings can only contain a single expression");
	}
	render(e) {
		return e;
	}
	update(e, [t]) {
		if (t === k || t === A) return t;
		let n = e.element, r = e.name;
		if (e.type === pt.PROPERTY) {
			if (t === n[r]) return k;
		} else if (e.type === pt.BOOLEAN_ATTRIBUTE) {
			if (!!t === n.hasAttribute(r)) return k;
		} else if (e.type === pt.ATTRIBUTE && n.getAttribute(r) === t + "") return k;
		return Jr(e), t;
	}
}), Qr = {
	delayLoaded: 150,
	delayLoading: 350,
	hold: 5e3
};
function $r() {
	return document.readyState;
}
function ei() {
	return $r() === "complete" ? "loaded" : "loading";
}
function ti() {
	return {
		at: performance.now(),
		load: ei()
	};
}
var ni = [], ri = new MessageChannel();
ri.port1.onmessage = () => {
	ni.shift()?.();
};
function ii(e) {
	ni.push(e), ri.port2.postMessage(0);
}
function V(e) {
	return e.replace(/\s+/g, " ").trim();
}
var ai = class {
	region;
	read;
	baseline = null;
	phase = "empty";
	waitNext = !1;
	writtenAt = 0;
	timer;
	emptySince;
	constructor(e) {
		this.read = e, this.region = document.createElement("div"), this.region.className = "announcer", this.region.setAttribute("aria-live", "off"), this.region.setAttribute("aria-atomic", "true"), this.emptySince = ti(), this.setBaseline(e());
	}
	live(e) {
		this.region.getAttribute("aria-live") === "off" && this.shown(), this.region.setAttribute("aria-live", e);
	}
	shown() {
		this.emptySince = ti();
	}
	takeBaseline() {
		this.setBaseline(this.read());
	}
	sameText(e) {
		return this.baseline !== null && this.baseline.text === this.normalise(e);
	}
	samePoliteness(e) {
		return this.baseline !== null && this.baseline.politeness === e;
	}
	trigger(e) {
		e && this.forget(), this.waitNext = !0, this.phase !== "releasing" && (this.phase === "holding" ? this.releaseHeld() : this.wait());
	}
	alert() {
		this.waitNext = !1, this.phase === "holding" ? this.releaseHeld() : this.phase === "waiting" && (this.stop(), this.phase = "empty");
	}
	cancel() {
		this.release();
	}
	setBaseline(e) {
		this.baseline = {
			text: this.normalise(e.text),
			politeness: e.politeness
		};
	}
	forget() {
		this.baseline = null;
	}
	normalise(e) {
		return V(e);
	}
	delay(e = ei()) {
		return e === "loaded" ? Qr.delayLoaded : Qr.delayLoading;
	}
	waitTime() {
		return 2 * this.delay();
	}
	minimumHold() {
		return Math.max(0, this.waitTime() - (performance.now() - this.writtenAt));
	}
	releaseHeld() {
		this.stop();
		let e = this.minimumHold();
		e <= 0 ? this.released() : (this.phase = "releasing", this.timer = setTimeout(() => {
			this.released();
		}, e));
	}
	released() {
		this.release(), this.waitNext && this.wait();
	}
	wait() {
		this.stop(), this.phase = "waiting", this.timer = setTimeout(() => {
			this.end();
		}, this.waitLength());
	}
	waitLength() {
		let e = this.emptySince.at + 2 * this.delay(this.emptySince.load) - performance.now();
		return Math.max(this.waitTime(), e);
	}
	end() {
		this.stop(), this.phase = "empty";
		let { text: e, politeness: t } = this.read(), n = this.normalise(e);
		this.recheck(n, t) && this.write(n, t);
	}
	recheck(e, t) {
		return e === "" ? !1 : this.baseline?.text !== e || this.baseline.politeness !== t;
	}
	write(e, t) {
		this.region.textContent = e, this.baseline = {
			text: e,
			politeness: t
		}, this.writtenAt = performance.now(), this.phase = "holding", this.hold();
	}
	hold() {
		this.stop(), this.timer = setTimeout(() => {
			this.release();
		}, Qr.hold);
	}
	release() {
		this.stop(), this.region.textContent !== "" && this.shown(), this.region.textContent = "", this.phase = "empty";
	}
	stop() {
		clearTimeout(this.timer), this.timer = void 0;
	}
}, oi = [
	"aria-label",
	"aria-invalid",
	"aria-required",
	"aria-disabled",
	"aria-description"
], si = "polite";
function ci(e, t) {
	return e === t ? "" : e instanceof Text ? e.data : [...e.childNodes].map((e) => ci(e, t)).join("");
}
var li = class extends j {
	static formAssociated = !0;
	static shadowRootOptions = {
		...j.shadowRootOptions,
		delegatesFocus: !0
	};
	static properties = {
		name: {
			type: String,
			reflect: !0,
			useDefault: !0
		},
		label: {
			type: String,
			reflect: !0,
			useDefault: !0
		},
		description: {
			type: String,
			reflect: !0,
			useDefault: !0
		},
		error: {
			type: String,
			reflect: !0,
			useDefault: !0
		},
		required: {
			type: Boolean,
			reflect: !0
		},
		disabled: {
			type: Boolean,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [
			...super.observedAttributes,
			...oi,
			"hidden"
		];
	}
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="label"],
    [part="description"],
    [part="error"] {
      display: block;
      inline-size: fit-content;
      max-inline-size: 100%;
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
      overflow-wrap: anywhere;
    }

    [part="label"] {
      font-weight: var(--ocelle-font-weight-strong);
      color: var(--ocelle-color-ink);
      margin-block-end: var(--ocelle-space-1);
    }

    [part="description"] {
      color: var(--ocelle-color-ink-muted);
      margin-block-end: var(--ocelle-space-1);
    }

    [part="error"] {
      color: var(--ocelle-color-danger);
      margin-block-start: var(--ocelle-space-1);
    }

    [part="label"][hidden],
    [part="description"][hidden],
    [part="error"][hidden] {
      display: none;
    }

    [part="control"] {
      box-sizing: border-box;
      display: block;
      inline-size: 100%;
      min-block-size: var(--ocelle-target-min);
      margin: 0;
      padding-block: var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-3);
      font: inherit;
      color: var(--ocelle-color-ink);
      background-color: var(--ocelle-color-sheet);
      border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
      border-radius: var(--ocelle-radius-2);
    }

    [part="control"]::placeholder {
      color: var(--ocelle-color-ink-muted);
      opacity: 1;
    }

    [part="control"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    [part="control"].invalid {
      border-width: var(--ocelle-bar-width);
    }

    .announcer {
      position: absolute;
      inline-size: var(--ocelle-border-width);
      block-size: var(--ocelle-border-width);
      margin: calc(-1 * var(--ocelle-border-width));
      padding: 0;
      border: 0;
      overflow: hidden;
      color: transparent;
      forced-color-adjust: none;
      white-space: nowrap;
    }

    @media not (forced-colors: active) {
      [part="control"].invalid {
        border-color: var(--ocelle-color-danger);
      }

      [part="control"]:disabled {
        color: var(--ocelle-color-disabled-ink);
        background-color: var(--ocelle-color-disabled-bg);
      }
    }

    @media (forced-colors: active) {
      [part="control"] {
        border-color: CanvasText;
      }

      [part="control"]:focus-visible {
        outline-color: Highlight;
      }

      [part="error"] {
        color: CanvasText;
      }
    }
  `;
	internals;
	announcer;
	current = "";
	lastCommitted = "";
	dirty = !1;
	formDisabled = !1;
	moving = !1;
	upgraded;
	#e = !1;
	#t = new MutationObserver(() => {
		this.requestUpdate();
	});
	constructor() {
		super(), this.upgraded = Ue(), this.internals = this.attachInternals(), this.name = "", this.label = "", this.description = "", this.error = "", this.required = !1, this.disabled = !1, this.announcer = this.createAnnouncer(() => this.reading()), this.announcer.live(si), this.syncFormValue(), this.addEventListener("focusin", () => {
			this.requestUpdate();
		});
	}
	get value() {
		return this.current;
	}
	set value(e) {
		this.current = e, this.dirty = !0, this.lastCommitted = this.current, this.syncFormValue(), this.requestUpdate();
	}
	get form() {
		return this.internals.form;
	}
	get labels() {
		return this.internals.labels;
	}
	get validity() {
		return this.internals.validity;
	}
	get validationMessage() {
		return this.internals.validationMessage;
	}
	get willValidate() {
		return this.internals.willValidate;
	}
	checkValidity() {
		return this.internals.checkValidity();
	}
	reportValidity() {
		return this.internals.reportValidity();
	}
	focus(e) {
		super.focus(e);
	}
	createAnnouncer(e) {
		return new ai(e);
	}
	reading() {
		return {
			text: this.error,
			politeness: si
		};
	}
	errorText() {
		return V(this.error);
	}
	syncFormValue() {
		this.internals.setFormValue(this.current, this.current);
	}
	syncValidity() {
		let e = this.control();
		this.internals.setValidity(e.validity, e.validationMessage, e);
	}
	computedName() {
		let e = V(this.getAttribute("aria-label") ?? "");
		return e === "" ? V([...[...this.internals.labels].map((e) => ci(e, this)), this.label].join(" ")) : e;
	}
	nameHolder(e) {
		return D`<span id="name" hidden>${e}</span>`;
	}
	observeLabels() {
		for (let e of this.internals.labels) this.#t.observe(e, {
			childList: !0,
			characterData: !0,
			subtree: !0
		});
	}
	invalidForAT() {
		return this.errorText() !== "" || this.getAttribute("aria-invalid") === "true";
	}
	requiredForAT() {
		return this.getAttribute("aria-required") === "true";
	}
	disabledForAT() {
		return this.getAttribute("aria-disabled") === "true";
	}
	effectivelyDisabled() {
		return this.disabled || this.formDisabled;
	}
	uncommitted() {
		return this.current !== this.lastCommitted;
	}
	commit() {
		this.uncommitted() && (this.lastCommitted = this.current, this.dispatchChange());
	}
	edited(e) {
		this.current = e, this.dirty = !0, this.syncFormValue(), this.syncValidity();
	}
	resetValue() {
		this.dirty = !1, this.current = this.initialValue(), this.lastCommitted = this.current, this.syncFormValue(), this.requestUpdate();
	}
	restoreValue(e) {
		this.current = String(e), this.dirty = !0, this.lastCommitted = this.current, this.syncFormValue(), this.requestUpdate();
	}
	defaultChanged() {
		this.dirty || (this.current = this.initialValue(), this.lastCommitted = this.current, this.syncFormValue());
	}
	formResetCallback() {
		this.resetValue();
	}
	formStateRestoreCallback(e) {
		this.restoreValue(e);
	}
	formDisabledCallback(e) {
		this.formDisabled = e, this.requestUpdate();
	}
	isFirstLoad() {
		return this.upgraded || $r() === "loading";
	}
	isMove() {
		return this.moving;
	}
	startMove() {
		this.moving = !0;
	}
	endMove() {
		this.moving = !1, !this.isConnected && this.announcer.cancel();
	}
	connectedCallback() {
		super.connectedCallback(), this.onConnect();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.startMove(), ii(() => {
			this.endMove();
		});
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate(), t !== n && (e === "hidden" ? this.onHidden(n !== null) : e === "error" && this.onError());
	}
	onConnect() {
		if (this.isMove()) return;
		let e = !this.#e;
		this.#e = !0, this.announcer.shown(), e && this.isFirstLoad() ? this.announcer.takeBaseline() : this.hidden || this.announcer.trigger(!0);
	}
	onHidden(e) {
		e ? this.announcer.cancel() : (this.announcer.shown(), this.announcer.trigger(!0));
	}
	onError() {
		this.errorText() === "" ? this.clearError() : !this.hidden && !this.announcer.sameText(this.error) && this.announcer.trigger(!1);
	}
	clearError() {
		this.announcer.cancel(), this.announcer.takeBaseline();
	}
	updated(e) {
		super.updated(e), this.observeLabels(), this.syncValidity();
	}
	render() {
		let e = V(this.label), t = V(this.description), n = this.errorText();
		return D`<label part="label" for="control" ?hidden=${e === ""}>${e}</label
      ><div part="description" id="description" ?hidden=${t === ""}>${t}</div
      >${this.renderControl()}<div part="error" id="error" ?hidden=${n === ""}>${n}</div
      >${this.nameHolder(this.computedName())}<span id="host-description" hidden>${V(this.getAttribute("aria-description") ?? "")}</span
      >${this.announcer.region}`;
	}
}, ui = [
	"text",
	"email",
	"url",
	"tel",
	"search",
	"password",
	"number"
];
function H(e) {
	return e ?? A;
}
function di(e) {
	return e instanceof HTMLButtonElement ? e.type === "submit" : e instanceof HTMLInputElement && (e.type === "submit" || e.type === "image");
}
function fi(e) {
	return e instanceof pi || e instanceof HTMLInputElement && [
		"text",
		"search",
		"url",
		"tel",
		"email",
		"password",
		"date",
		"month",
		"week",
		"time",
		"datetime-local",
		"number"
	].includes(e.type);
}
var pi = class extends li {
	static properties = {
		type: {
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		},
		placeholder: {
			type: String,
			reflect: !0
		},
		autocomplete: {
			type: String,
			reflect: !0
		},
		inputMode: {
			type: String,
			reflect: !0,
			attribute: "inputmode"
		},
		pattern: {
			type: String,
			reflect: !0
		},
		min: {
			type: String,
			reflect: !0
		},
		max: {
			type: String,
			reflect: !0
		},
		step: {
			type: String,
			reflect: !0
		},
		minLength: {
			type: Number,
			reflect: !0,
			attribute: "minlength"
		},
		maxLength: {
			type: Number,
			reflect: !0,
			attribute: "maxlength"
		},
		readOnly: {
			type: Boolean,
			reflect: !0,
			attribute: "readonly"
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "value"];
	}
	constructor() {
		super(), this.readOnly = !1;
	}
	get type() {
		let e = this.getAttribute("type");
		return ui.find((t) => t === e) ?? "text";
	}
	set type(e) {
		let t = this.getAttribute("type");
		e !== t && (t !== null || e !== this.type) && this.setAttribute("type", e);
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), e === "value" && this.defaultChanged();
	}
	control() {
		return this.shadowRoot?.getElementById("control");
	}
	initialValue() {
		return this.getAttribute("value") ?? "";
	}
	dispatchChange() {
		this.dispatchEvent(new CustomEvent("ocelle-form-input-change", {
			detail: { value: this.value },
			bubbles: !0,
			composed: !0
		}));
	}
	onInput() {
		this.edited(this.control().value);
	}
	onChange() {
		this.commit();
	}
	onKeydown(e) {
		e.key !== "Enter" || e.isComposing || (e.preventDefault(), this.commit(), this.implicitSubmit());
	}
	implicitSubmit() {
		let e = this.internals.form;
		if (e === null) return;
		let t = [...e.getRootNode().querySelectorAll("button, input")].filter((t) => t.form === e).find(di);
		t === void 0 ? this.blockingFields(e) === 1 && e.requestSubmit() : t.click();
	}
	blockingFields(e) {
		return [...e.elements].filter(fi).length;
	}
	renderControl() {
		return D`<input
      part="control"
      id="control"
      class=${I({ invalid: this.errorText() !== "" })}
      type=${this.type}
      .value=${Zr(this.current)}
      placeholder=${H(this.placeholder)}
      autocomplete=${H(this.autocomplete)}
      inputmode=${H(this.inputMode)}
      pattern=${H(this.pattern)}
      min=${H(this.min)}
      max=${H(this.max)}
      step=${H(this.step)}
      minlength=${H(this.minLength)}
      maxlength=${H(this.maxLength)}
      ?readonly=${this.readOnly}
      ?required=${this.required}
      ?disabled=${this.effectivelyDisabled()}
      aria-labelledby="name"
      aria-describedby="description host-description error"
      aria-invalid=${this.invalidForAT() ? "true" : A}
      aria-required=${this.requiredForAT() ? "true" : A}
      aria-disabled=${this.disabledForAT() ? "true" : A}
      @input=${() => {
			this.onInput();
		}}
      @change=${() => {
			this.onChange();
		}}
      @keydown=${(e) => {
			this.onKeydown(e);
		}}
    />`;
	}
};
P("ocelle-form-input", pi);
// src/ocelle-form-select.ts
function mi(e) {
	let t = e.cloneNode(!0);
	for (let e of [t, ...t.querySelectorAll("[id]")]) e.removeAttribute("id");
	return t;
}
var hi = (e) => e.localName === "option" || e.localName === "optgroup";
P("ocelle-form-select", class extends li {
	static styles = [li.styles, o`
      .field {
        position: relative;
        color: var(--ocelle-color-ink);
      }

      [part="control"] {
        appearance: none;
        padding-inline-end: calc(var(--ocelle-space-3) + var(--ocelle-icon-size) + var(--ocelle-space-2));
      }

      svg {
        position: absolute;
        inset-block: 0;
        inset-inline-end: var(--ocelle-space-3);
        inline-size: var(--ocelle-icon-size);
        block-size: var(--ocelle-icon-size);
        margin-block: auto;
        pointer-events: none;
      }
    `];
	#e = new MutationObserver((e) => {
		this.optionsChanged(e);
	});
	constructor() {
		super(), this.#e.observe(this, this.optionObservation());
	}
	get value() {
		return super.value;
	}
	set value(e) {
		super.value = e, this.hasUpdated && this.showChoice();
	}
	optionObservation() {
		return {
			childList: !0,
			subtree: !0,
			characterData: !0,
			attributes: !0,
			attributeFilter: [
				"value",
				"label",
				"selected",
				"disabled"
			]
		};
	}
	optionsChanged(e) {
		this.hasUpdated && e.some((e) => e.type !== "attributes" || e.target !== this) && this.mirrorOptions();
	}
	mirrorOptions() {
		let e = this.control();
		e.replaceChildren(...[...this.children].filter(hi).map(mi)), this.dirty && ![...e.options].some((e) => e.value === this.current) ? (e.selectedIndex = this.firstEnabled([...e.options]), this.chosen()) : this.showChoice(), this.syncValidity();
	}
	showChoice() {
		let e = this.control();
		this.dirty ? e.value = this.current : e.selectedIndex = this.defaultIndex([...e.options]), this.chosen();
	}
	chosen() {
		let e = this.control().value;
		e !== this.current && (this.current = e, this.lastCommitted = e), this.syncFormValue();
	}
	firstEnabled(e) {
		return e.findIndex((e) => !e.matches(":disabled"));
	}
	defaultIndex(e) {
		let t = e.findLastIndex((e) => e.defaultSelected);
		return t === -1 ? this.firstEnabled(e) : t;
	}
	listedOptions() {
		return [...this.querySelectorAll(":scope > option, :scope > optgroup > option")];
	}
	onConnect() {
		super.onConnect(), this.syncFormValue();
	}
	syncFormValue() {
		if (this.hasUpdated) {
			let e = this.control().selectedIndex !== -1;
			this.internals.setFormValue(e ? this.current : null, this.current);
			return;
		}
		let e = this.listedOptions(), t = this.dirty ? e.find((e) => e.value === this.current) : e[this.defaultIndex(e)], n = t?.value ?? this.current;
		this.internals.setFormValue(t?.matches(":enabled") ? n : null, n);
	}
	control() {
		return this.shadowRoot?.getElementById("control");
	}
	initialValue() {
		let e = this.listedOptions();
		return e[this.defaultIndex(e)]?.value ?? "";
	}
	dispatchChange() {
		this.dispatchEvent(new CustomEvent("ocelle-form-select-change", {
			detail: { value: this.value },
			bubbles: !0,
			composed: !0
		}));
	}
	onInput() {
		this.edited(this.control().value);
	}
	firstUpdated() {
		this.mirrorOptions();
	}
	updated(e) {
		this.showChoice(), super.updated(e);
	}
	renderControl() {
		return D`<div class=${I({
			field: !0,
			off: this.effectivelyDisabled()
		})}><select
      part="control"
      id="control"
      class=${I({ invalid: this.errorText() !== "" })}
      ?required=${this.required}
      ?disabled=${this.effectivelyDisabled()}
      aria-labelledby="name"
      aria-describedby="description host-description error"
      aria-invalid=${this.invalidForAT() ? "true" : A}
      aria-required=${this.requiredForAT() ? "true" : A}
      aria-disabled=${this.disabledForAT() ? "true" : A}
      @input=${() => {
			this.onInput();
		}}
      @change=${() => {
			this.commit();
		}}
    ></select>${zt(Bt["chevron-down"])}</div>`;
	}
});
// src/ocelle-form-textarea.ts
function gi(e) {
	return e.replace(/\r\n?/g, "\n");
}
var _i = document.createElement("textarea");
_i.required = !0, P("ocelle-form-textarea", class extends li {
	static properties = {
		name: {
			type: String,
			useDefault: !0
		},
		required: { type: Boolean },
		disabled: { type: Boolean },
		readOnly: {
			type: Boolean,
			attribute: "readonly"
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "value"];
	}
	static styles = [li.styles, o`
      [part="control"] {
        resize: vertical;
        overflow-wrap: anywhere;
      }

      [part="control"]:read-only:not(:disabled) {
        border-style: dashed;
      }

      @media (forced-colors: active) {
        [part="control"]:disabled {
          border-color: GrayText;
        }
      }
    `];
	constructor() {
		super(), this.readOnly = !1, this.addEventListener("invalid", () => {
			this.hasUpdated || this.performUpdate();
		});
	}
	requestUpdate(e, t, n, r, i) {
		super.requestUpdate(e, t, n, r, i), e === "name" && this.name !== (this.getAttribute("name") ?? "") && this.setAttribute("name", this.name), (e === "required" || e === "disabled" || e === "readOnly") && (this.toggleAttribute(e, this[e]), this.syncValidity());
	}
	get value() {
		return super.value;
	}
	set value(e) {
		super.value = gi(e);
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), e === "value" && this.defaultChanged();
	}
	formDisabledCallback(e) {
		super.formDisabledCallback(e), this.syncValidity();
	}
	initialValue() {
		return gi(this.getAttribute("value") ?? "");
	}
	restoreValue(e) {
		super.restoreValue(gi(String(e)));
	}
	control() {
		return this.shadowRoot?.getElementById("control");
	}
	syncFormValue() {
		super.syncFormValue(), this.syncValidity();
	}
	syncValidity() {
		if (this.required && !this.readOnly && !this.effectivelyDisabled() && this.current === "") {
			let e = this.shadowRoot?.querySelector("#control") ?? void 0;
			this.internals.setValidity({ valueMissing: !0 }, _i.validationMessage, e);
		} else this.internals.setValidity({});
	}
	dispatchChange() {
		this.dispatchEvent(new CustomEvent("ocelle-form-textarea-change", {
			detail: { value: this.value },
			bubbles: !0,
			composed: !0
		}));
	}
	renderControl() {
		return D`<textarea
      part="control"
      id="control"
      class=${I({ invalid: this.errorText() !== "" })}
      .value=${Zr(this.current)}
      ?readonly=${this.readOnly}
      ?required=${this.required}
      ?disabled=${this.effectivelyDisabled()}
      aria-labelledby="name"
      aria-describedby="description host-description error"
      aria-invalid=${this.invalidForAT() ? "true" : A}
      aria-required=${this.requiredForAT() ? "true" : A}
      aria-disabled=${this.disabledForAT() ? "true" : A}
      @input=${() => {
			this.edited(this.control().value);
		}}
      @change=${() => {
			this.commit();
		}}
    ></textarea>`;
	}
});
// src/link-target.ts
function vi(e, t, n) {
	if (e === null || !URL.canParse(e, t)) return null;
	let r = new URL(e, t);
	return r.protocol === "http:" || r.protocol === "https:" || r.protocol === n ? r.href : null;
}
P("ocelle-link", class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		delegatesFocus: !0
	};
	static properties = {
		href: {
			type: String,
			reflect: !0
		},
		label: { type: String }
	};
	static styles = o`
    :host {
      display: inline;
    }

    :host([hidden]) {
      display: none;
    }

    [part="anchor"] {
      text-decoration-line: underline;
      cursor: pointer;
      outline: none;
    }

    [part="anchor"]:focus-visible {
      outline: var(--ocelle-focus-width) solid;
      outline-offset: var(--ocelle-focus-offset);
    }

    @media not (forced-colors: active) {
      [part="anchor"] {
        color: var(--ocelle-color-link);
      }

      [part="anchor"]:hover {
        color: var(--ocelle-color-link-hover);
      }

      [part="anchor"]:focus-visible {
        outline-color: var(--ocelle-color-focus);
      }
    }

    @media (forced-colors: active) {
      [part="anchor"] {
        color: LinkText;
      }

      [part="anchor"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	#e = document.createElement("a");
	constructor() {
		super(), this.#e.setAttribute("part", "anchor"), this.#e.append(document.createElement("slot")), this.#e.addEventListener("click", this.#n), this.#e.addEventListener("keydown", this.#r), this.#e.addEventListener("pointerdown", this.#t);
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return e.append(this.#e), this.#t(), e;
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.#t();
	}
	updated() {
		let e = typeof this.label == "string" ? this.label.trim() : "";
		e === "" ? this.#e.removeAttribute("aria-label") : this.#e.setAttribute("aria-label", e);
	}
	#t = () => {
		let e = this.#e, t = this.getAttribute("href");
		t !== null && vi(t, document.baseURI, location.protocol) !== null ? (e.setAttribute("href", t), e.removeAttribute("role"), e.removeAttribute("tabindex")) : (e.removeAttribute("href"), e.setAttribute("role", "link"), e.setAttribute("tabindex", "0"));
	};
	#n = (e) => {
		e.ctrlKey || e.metaKey || e.shiftKey || e.button === 0 && (e.preventDefault(), this.#i());
	};
	#r = (e) => {
		e.key === "Enter" && (this.#t(), e.ctrlKey || e.metaKey || e.shiftKey || e.currentTarget.hasAttribute("href") || this.#i());
	};
	#i() {
		let e = this.getAttribute("href");
		if (!this.dispatchEvent(new CustomEvent("ocelle-link-activate", {
			bubbles: !0,
			composed: !0,
			cancelable: !0,
			detail: { href: e }
		}))) return;
		let t = vi(e, document.baseURI, location.protocol);
		t !== null && location.assign(t);
	}
});
// src/list-detail-measure.ts
var yi = class {
	sheet = new CSSStyleSheet();
	#e;
	#t;
	#n;
	#r;
	#i = new MutationObserver(() => {
		this.schedule();
	});
	#a;
	#o = !1;
	#s;
	#c;
	constructor(e, t) {
		this.#e = e, this.#t = t, this.sheet.replaceSync(".sizer {} .grid {}"), this.#n = this.sheet.cssRules.item(0), this.#r = this.sheet.cssRules.item(1);
	}
	observe(e) {
		this.#i.disconnect();
		for (let t of e) this.#i.observe(t, {
			childList: !0,
			characterData: !0,
			subtree: !0
		});
	}
	schedule() {
		this.#a === void 0 && (this.#a = requestAnimationFrame(() => {
			this.#a = void 0, this.measure(), this.#t();
		}));
	}
	suspend() {
		this.#o = !0;
	}
	resume() {
		this.#o && this.schedule();
	}
	measure() {
		let e = this.#e();
		if (e === null) return;
		if (e.getClientRects().length === 0) {
			this.#o = !0;
			return;
		}
		this.#o = !1;
		let t = String(e.getAttribute("data-tier"));
		e.setAttribute("data-tier", "max");
		let n = e.getBoundingClientRect().width;
		e.setAttribute("data-tier", "min");
		let r = e.getBoundingClientRect().width;
		e.setAttribute("data-tier", t), n !== this.#s && (this.#s = n, this.#n.style.setProperty("inline-size", `${String(n)}px`)), r !== this.#c && (this.#c = r, this.#r.style.setProperty("min-inline-size", `${String(r)}px`));
	}
	disconnect() {
		this.#i.disconnect(), this.#a !== void 0 && cancelAnimationFrame(this.#a), this.#a = void 0;
	}
}, bi = {
	"": "detail",
	list: "list",
	inspector: "inspector"
}, xi = [
	"narrow",
	"detailOpen",
	"collapseBelow",
	"inspectorBelow"
];
P("ocelle-list-detail", class extends j {
	static properties = {
		collapseBelow: {
			type: String,
			attribute: "collapse-below"
		},
		inspectorBelow: {
			type: String,
			attribute: "inspector-below"
		},
		narrow: {
			type: Boolean,
			reflect: !0
		},
		detailOpen: {
			type: Boolean,
			reflect: !0,
			attribute: "detail-open"
		}
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .grid {
      display: grid;
      grid-template-columns: 1fr;
      grid-template-areas: "sizer" "list" "detail" "inspector";
    }

    .probe {
      block-size: 0;
    }

    .edges {
      position: absolute;
      box-sizing: content-box;
      inline-size: 0;
      block-size: 0;
      padding-inline: inherit;
      border-inline-width: inherit;
      border-inline-style: inherit;
    }

    .sizer {
      display: block;
      grid-area: sizer;
      block-size: 0;
      max-inline-size: 100%;
    }

    .pane {
      box-sizing: border-box;
      min-inline-size: 0;
      contain: inline-size;
    }

    .list {
      grid-area: list;
    }

    .detail {
      grid-area: detail;
    }

    .inspector {
      grid-area: inspector;
      display: none;
    }

    .grid[data-inspector] .inspector {
      display: block;
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .grid[data-tier="one"]:not([data-open]) .detail,
    .grid[data-tier="one"]:not([data-open]) .inspector,
    .grid[data-tier="one"][data-open] .list {
      display: none;
    }

    .grid[data-tier="two"],
    .grid[data-tier="max"] {
      grid-template-columns: var(--ocelle-list-track-width) 1fr;
      grid-template-areas: "sizer sizer" "list detail" "list inspector";
    }

    .grid[data-tier="three"],
    .grid[data-tier="max"][data-inspector] {
      grid-template-columns: var(--ocelle-list-track-width) 1fr var(--ocelle-shell-inspector-width);
      grid-template-areas: "sizer sizer sizer" "list detail inspector";
    }

    .grid[data-tier="two"] .detail,
    .grid[data-tier="two"] .inspector,
    .grid[data-tier="three"] .detail,
    .grid[data-tier="three"] .inspector,
    .grid[data-tier="max"] .detail,
    .grid[data-tier="max"] .inspector {
      border-inline-start: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    .grid[data-tier="three"] .inspector,
    .grid[data-tier="max"] .inspector {
      border-block-start: none;
    }

    .grid[data-tier="max"] {
      inline-size: max-content;
      min-inline-size: 0;
    }

    .grid[data-tier="min"] {
      display: block;
      inline-size: min-content;
      min-inline-size: 0;
    }

    .grid[data-tier="max"] .pane,
    .grid[data-tier="min"] .pane {
      contain: none;
    }

    .grid[data-tier="max"] .sizer,
    .grid[data-tier="min"] .sizer {
      display: none;
    }

    .pane:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: calc(var(--ocelle-focus-width) * -1);
    }

    @media (forced-colors: active) {
      .pane:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	#e = new yi(() => this.renderRoot.querySelector(".grid"), () => {
		this.#l();
	});
	#t = new ResizeObserver((e) => {
		if (!this.#u()) {
			this.#e.suspend();
			return;
		}
		this.#e.resume();
		let t = e.find((e) => e.target.classList.contains("probe"))?.contentBoxSize[0]?.inlineSize;
		t !== void 0 && (this.#r = t), this.#c();
	});
	#n = 0;
	#r = 0;
	#i = !1;
	#a = "one";
	#o = [
		"list",
		"detail",
		"inspector"
	];
	#s;
	constructor() {
		super(), this.narrow = !1, this.detailOpen = !1;
	}
	remeasure() {
		this.isConnected && this.#e.schedule();
	}
	connectedCallback() {
		super.connectedCallback(), this.#h();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#t.disconnect(), this.#e.disconnect();
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return e instanceof ShadowRoot && (e.adoptedStyleSheets = [...e.adoptedStyleSheets, this.#e.sheet]), e;
	}
	willUpdate(e) {
		this.hasUpdated ? xi.some((t) => e.has(t)) && this.#e.measure() : this.#n = this.getBoundingClientRect().width;
		let t = getComputedStyle(this), n = Number.parseFloat(getComputedStyle(document.documentElement).fontSize), r = Number.parseFloat(t.fontSize), i = jn({
			attribute: this.collapseBelow,
			token: t.getPropertyValue("--ocelle-list-detail-collapse"),
			published: Tn,
			rootFontSize: n,
			hostFontSize: r
		}), a = jn({
			attribute: this.inspectorBelow,
			token: t.getPropertyValue("--ocelle-list-detail-inspector-collapse"),
			published: En,
			rootFontSize: n,
			hostFontSize: r
		});
		this.#a = Nn({
			measured: this.#n,
			collapseAt: i,
			inspectorAt: a,
			narrow: this.narrow,
			hasInspector: this.#i
		});
		let o = Pn(this.#a, this.detailOpen, this.#i), s = this.#d();
		this.#s = s !== void 0 && this.#o.includes(s) && !o.includes(s) ? o[0] : void 0, this.#o = o;
	}
	render() {
		return D`<div class="probe" aria-hidden="true"></div><div class="edges" aria-hidden="true"></div><div class="grid" data-tier=${this.#a} ?data-open=${this.detailOpen} ?data-inspector=${this.#i}>
      <svg class="sizer" aria-hidden="true"></svg>
      <div class="pane list" @focusout=${this.#p}><slot name="list" @slotchange=${this.#m}></slot></div>
      <div class="pane detail" @focusout=${this.#p}><slot @slotchange=${this.#m}></slot></div>
      <div class="pane inspector" @focusout=${this.#p}><slot name="inspector" @slotchange=${this.#m}></slot></div>
    </div>`;
	}
	firstUpdated() {
		this.#h(), this.#e.schedule();
	}
	updated() {
		let e = this.#s;
		if (this.#s = void 0, e === void 0) return;
		let t = this.renderRoot.querySelector(`.pane.${e}`);
		t !== null && (t.setAttribute("tabindex", "-1"), t.focus());
	}
	#c() {
		let e = getComputedStyle(this), t = [
			"padding-inline-start",
			"padding-inline-end",
			"border-inline-start-width",
			"border-inline-end-width"
		].reduce((t, n) => t + Number.parseFloat(e.getPropertyValue(n)), 0), n = this.#r + t;
		n !== this.#n && (this.#n = n, this.requestUpdate());
	}
	#l() {
		if (this.#u()) {
			for (let e of this.renderRoot.querySelectorAll(".probe")) this.#r = Number.parseFloat(getComputedStyle(e).inlineSize);
			this.#c();
		}
	}
	#u() {
		return this.renderRoot.querySelector(".probe")?.getClientRects().length !== 0;
	}
	#d() {
		let e = this.getRootNode().activeElement;
		if (e === null) return;
		if (e === this) return this.#f(this.shadowRoot?.activeElement?.closest(".pane") ?? null);
		if (!this.contains(e)) return;
		let t = e;
		for (; t.parentElement !== this && t.parentElement !== null;) t = t.parentElement;
		return bi[t.getAttribute("slot") ?? ""];
	}
	#f(e) {
		if (e !== null) return [
			"list",
			"detail",
			"inspector"
		].find((t) => e.classList.contains(t));
	}
	#p = (e) => {
		e.currentTarget.removeAttribute("tabindex");
	};
	#m = () => {
		this.#g(), this.#e.schedule();
	};
	#h() {
		for (let e of this.renderRoot.querySelectorAll(".probe")) this.#t.observe(e);
		for (let e of this.renderRoot.querySelectorAll(".edges")) this.#t.observe(e, { box: "border-box" });
		this.#g();
	}
	#g() {
		let e = [...this.renderRoot.querySelectorAll("slot")];
		this.#e.observe(e.flatMap((e) => e.assignedElements()));
		let t = [...this.children].some((e) => e.slot === "inspector");
		t !== this.#i && (this.#i = t, this.requestUpdate());
	}
});
// src/selection-icon-name.ts
var Si = /* @__PURE__ */ new WeakMap();
function Ci(e, t) {
	e.getAttribute("aria-hidden") !== "true" && e.setAttribute("aria-hidden", "true"), t.takeRecords();
}
var wi = class {
	#e = /* @__PURE__ */ new Set();
	slotChanged = (e) => {
		let t = e.currentTarget, n = new Set(t.assignedElements().filter((e) => e.matches("svg")));
		for (let e of n) this.#t(e);
		for (let e of this.#e) n.has(e) || this.#n(e);
		this.#e = n;
	};
	#t(e) {
		let t = Si.get(e);
		if (t !== void 0) {
			t.owner = this;
			return;
		}
		let n = {
			owner: this,
			authored: e.getAttribute("aria-hidden"),
			observer: new MutationObserver(() => {
				n.authored = e.getAttribute("aria-hidden"), Ci(e, n.observer);
			})
		};
		Si.set(e, n), n.observer.observe(e, { attributeFilter: ["aria-hidden"] }), Ci(e, n.observer);
	}
	#n(e) {
		let t = Si.get(e);
		t?.owner === this && (t.observer.takeRecords().length > 0 && (t.authored = e.getAttribute("aria-hidden")), t.observer.disconnect(), t.authored === null ? e.removeAttribute("aria-hidden") : e.setAttribute("aria-hidden", t.authored), Si.delete(e));
	}
};
// src/selection.ts
function Ti(e, t) {
	return e === null || e.trim() === "" ? String(t) : e;
}
function Ei(e, t) {
	return e.find((e) => e.node === t);
}
function Di(e, t) {
	return e.find((e) => !e.disabled && (t === void 0 || e.value === t))?.node ?? null;
}
function Oi(e, t) {
	return Ei(t, e.selected)?.value ?? "";
}
function ki(e, t, n) {
	return e === "listbox" || t !== null ? t : Di(n);
}
function Ai(e, t, n, r) {
	if (r === Oi(t, n)) return {
		selected: ki(e, t.selected, n),
		remembered: null
	};
	let i = Di(n, r);
	return i === null ? {
		selected: e === "listbox" ? null : ki(e, t.selected, n),
		remembered: r === "" ? null : r
	} : {
		selected: i,
		remembered: null
	};
}
function ji(e, t, n) {
	let r = Ei(t, n);
	return r === void 0 || r.disabled ? {
		state: e,
		changed: !1
	} : {
		state: {
			selected: n,
			remembered: null
		},
		changed: n !== e.selected
	};
}
function Mi(e, t) {
	for (let n of e) {
		let e = t(n);
		if (e !== void 0 && !e.disabled) return e.node;
	}
	return null;
}
function Ni(e, t, n) {
	let r = t.findIndex((e) => e.node === n);
	if (r !== -1) {
		let e = (e) => e;
		return Mi(t.slice(r + 1), e) ?? Mi(t.slice(0, r).reverse(), e);
	}
	let i = e.findIndex((e) => e.node === n);
	if (i === -1) return null;
	let a = (e) => Ei(t, e.node);
	return Mi(e.slice(i + 1), a) ?? Mi(e.slice(0, i).reverse(), a);
}
function Pi(e, t, n, r) {
	let i = t.remembered === null ? null : Di(r, t.remembered);
	if (i !== null) return {
		selected: i,
		remembered: null
	};
	let a = Ei(r, t.selected);
	return e === "listbox" ? {
		selected: a === void 0 ? null : t.selected,
		remembered: t.remembered
	} : a !== void 0 && !a.disabled ? t : {
		selected: Ni(n, r, t.selected) ?? Di(r),
		remembered: t.remembered
	};
}
function Fi(e, t, n, r, i) {
	let a = Pi(e, t, n, r);
	if (i === null) return {
		state: a,
		focus: null
	};
	let o = e !== "listbox" && i === t.selected;
	return o && a.selected !== null ? {
		state: a,
		focus: a.selected
	} : Ei(r, i) === void 0 ? {
		state: a,
		focus: o ? null : Ni(n, r, i)
	} : {
		state: a,
		focus: i
	};
}
function Ii(e, t, n) {
	for (let r of [e.selected, n]) {
		let e = Ei(t, r);
		if (e !== void 0 && !e.disabled) return e.node;
	}
	return Di(t);
}
var Li = {
	focused: null,
	blurred: null,
	lastFocused: null
};
function Ri(e, t) {
	return {
		focused: t,
		blurred: null,
		lastFocused: t
	};
}
function zi(e, t, n) {
	return {
		focused: null,
		blurred: n === null ? t : null,
		lastFocused: e.lastFocused
	};
}
function Bi(e, t, n) {
	let { blurred: r } = e, i = r !== null && n && t.includes(r) ? r : null;
	return {
		record: {
			...e,
			blurred: null
		},
		hadFocus: i
	};
}
var Vi = class {
	#e;
	#t;
	#n = [];
	#r = {
		selected: null,
		remembered: null
	};
	#i = Li;
	constructor(e, t) {
		this.#e = e, this.#t = t;
	}
	get entries() {
		return this.#n;
	}
	get selected() {
		return this.#r.selected;
	}
	get remembered() {
		return this.#r.remembered;
	}
	get value() {
		return Oi(this.#r, this.#n);
	}
	get record() {
		return this.#i;
	}
	tabStop() {
		return Ii(this.#r, this.#n, this.#i.lastFocused);
	}
	set(e, t) {
		let { record: n, hadFocus: r } = Bi(this.#i, this.#t.take().flat(), t);
		this.#i = n;
		let i = this.#a(r ?? n.focused);
		return this.#r = Ai(this.#e, this.#r, this.#n, e), i;
	}
	select(e) {
		let { state: t, changed: n } = ji(this.#r, this.#n, e);
		return this.#r = t, n;
	}
	batch() {
		return this.#a(this.#i.focused);
	}
	delivered(e, t) {
		let { record: n, hadFocus: r } = Bi(this.#i, e.flat(), t);
		return this.#i = n, this.#a(r ?? n.focused);
	}
	focusIn(e) {
		this.#i = Ri(this.#i, e);
	}
	focusOut(e, t) {
		return this.#i = zi(this.#i, e, t), this.#i.blurred !== null;
	}
	afterBlur(e) {
		let t = this.#t.take(), { record: n, hadFocus: r } = Bi(this.#i, t.flat(), e);
		return this.#i = n, t.length === 0 ? null : this.#a(r);
	}
	#a(e) {
		let t = this.#t.read(), { state: n, focus: r } = Fi(this.#e, this.#r, this.#n, t, e);
		return this.#n = t, this.#r = n, r;
	}
}, Hi = class extends j {
	static properties = {
		disabled: {
			type: Boolean,
			reflect: !0
		},
		value: {
			type: String,
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		}
	};
	static styles = [We, o`
      :host {
        display: flex;
        position: relative;
        align-items: center;
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-min);
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        color: var(--ocelle-color-ink);
        overflow-wrap: anywhere;
        cursor: default;
        outline: none;
        scroll-margin: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
      }

      :host([hidden]) {
        display: none;
      }

      .icon-row {
        min-inline-size: 0;
      }

      .label {
        min-inline-size: 0;
      }

      slot:not([name])::slotted(*) {
        inline-size: auto !important;
        block-size: auto !important;
        flex: initial !important;
      }

      :host([aria-selected="true"])::before {
        content: "";
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        inline-size: var(--ocelle-bar-width);
      }

      :host(:focus-visible)::after {
        content: "";
        position: absolute;
        inset: calc(-1 * (var(--ocelle-focus-width) + var(--ocelle-focus-offset)));
        border: var(--ocelle-focus-width) solid;
        pointer-events: none;
        z-index: 2;
      }

      @media not (forced-colors: active) {
        :host(:hover:not([aria-disabled="true"])) {
          background: var(--ocelle-color-hover-bg);
        }

        :host([aria-disabled="true"]) {
          color: var(--ocelle-color-disabled-ink);
        }

        :host([aria-selected="true"])::before {
          background: var(--ocelle-color-accent-strong);
        }

        :host(:focus-visible)::after {
          border-color: var(--ocelle-color-focus);
        }
      }

      @media (forced-colors: active) {
        :host([aria-selected="true"])::before {
          forced-color-adjust: none;
          background: Highlight;
        }

        :host(:focus-visible)::after {
          forced-color-adjust: none;
          border-color: Highlight;
        }
      }
    `];
	#e = Sr(this);
	#t = new wi();
	constructor() {
		super(), this.disabled = !1;
	}
	get value() {
		let e = [...this.parentElement?.children ?? []].filter((e) => e.localName === this.localName);
		return Ti(this.getAttribute("value"), e.indexOf(this));
	}
	set value(e) {
		this.setAttribute("value", e);
	}
	attributeChangedCallback(e, t, n) {
		e !== "value" && super.attributeChangedCallback(e, t, n);
	}
	connectedCallback() {
		super.connectedCallback(), this.#e.role = this.parentElement?.localName === "ocelle-listbox" ? "option" : null;
	}
	render() {
		return D`<span class="icon-row"><span class="icon-slot" aria-hidden="true"><slot name="icon" @slotchange=${this.#t.slotChanged}></slot></span><span class="label"><slot></slot></span></span>`;
	}
};
P("ocelle-option", Hi);
// src/roving.ts
function Ui(e, t, n) {
	let r = n ? -1 : 1;
	return t !== "inline" && e === "ArrowDown" ? 1 : t !== "inline" && e === "ArrowUp" ? -1 : t !== "block" && e === "ArrowRight" ? r : t !== "block" && e === "ArrowLeft" ? -r : 0;
}
function Wi(e, t) {
	let { index: n, enabled: r } = t, i = r.indexOf(!0);
	if (e === "Home" || e === "End") return i === -1 ? null : e === "Home" ? i : r.lastIndexOf(!0);
	let a = Ui(e, t.axis, t.rtl);
	if (a === 0 || i === -1) return null;
	let o = r.map((e, t) => t), s = a === 1 ? o.slice(n + 1) : o.slice(0, n).reverse(), c = a === 1 ? o.slice(0, n) : o.slice(n + 1).reverse();
	return (t.wrap ? [...s, ...c] : s).find((e) => r[e] === !0) ?? n;
}
function Gi(e, t) {
	return !e.defaultPrevented && t.includes(e.target);
}
var Ki = class {
	#e;
	#t;
	constructor(e, t) {
		this.#e = e, this.#t = t, e.addController(this);
	}
	hostConnected() {
		this.#e.addEventListener("keydown", this.#n);
	}
	hostDisconnected() {
		this.#e.removeEventListener("keydown", this.#n);
	}
	#n = (e) => {
		let t = this.#t.children();
		if (!Gi(e, t)) return;
		let n = e.target;
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault(), this.#t.choose(n, e.key);
			return;
		}
		let r = getComputedStyle(this.#e).direction === "rtl", i = Wi(e.key, {
			index: t.indexOf(n),
			enabled: t.map(this.#t.enabled),
			wrap: this.#t.wrap,
			rtl: r,
			axis: this.#t.axis
		});
		if (i === null) return;
		e.preventDefault();
		let a = t[i];
		a !== void 0 && (a.focus({ focusVisible: !0 }), this.#t.moved?.(a));
	};
}, qi = [
	"aria-selected",
	"aria-disabled",
	"tabindex"
], Ji = class extends j {
	static properties = {
		label: { type: String },
		value: {
			type: String,
			noAccessor: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
    }

    :host([hidden]) {
      display: none;
    }

    [part="list"] {
      flex: 1 1 auto;
      min-block-size: 0;
      overflow: auto;
      padding: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
      outline: none;
    }
  `;
	#e = Sr(this);
	#t = new MutationObserver((e) => {
		this.#a(this.#n.delivered(Yi(e), Xi()));
	});
	#n = new Vi("listbox", {
		read: () => this.#i().map((e, t) => ({
			node: e,
			value: Ti(e.getAttribute("value"), t),
			disabled: e.hasAttribute("disabled")
		})),
		take: () => Yi(this.#t.takeRecords())
	});
	#r = /* @__PURE__ */ new Set();
	constructor() {
		super(), Zi(this.#e, "listbox"), new Ki(this, {
			axis: "block",
			wrap: !1,
			children: () => this.#n.entries.map((e) => e.node),
			enabled: (e) => !e.hasAttribute("disabled"),
			choose: (e, t) => {
				this.#d(e, t);
			}
		}), this.addEventListener("focusin", this.#f, { capture: !0 }), this.addEventListener("focusout", this.#p, { capture: !0 }), this.addEventListener("mousedown", this.#m), this.addEventListener("click", this.#h), this.addEventListener("dblclick", this.#g);
	}
	get value() {
		return this.#n.value;
	}
	set value(e) {
		this.#a(this.#n.set(e, Xi()));
	}
	attributeChangedCallback(e, t, n) {
		e === "value" ? this.value = n ?? "" : (super.attributeChangedCallback(e, t, n), this.requestUpdate());
	}
	connectedCallback() {
		super.connectedCallback(), this.#t.observe(this, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: ["value", "disabled"]
		}), this.#a(this.#n.batch()), this.performUpdate();
	}
	updated() {
		this.#e.ariaLabel = R(this.label, this.getAttribute("aria-label")) ?? null;
	}
	render() {
		return D`<div part="list" tabindex="-1"><slot></slot></div>`;
	}
	#i() {
		return [...this.children].filter((e) => e.localName === "ocelle-option");
	}
	#a(e) {
		let t = this.#n.tabStop(), n = /* @__PURE__ */ new Set();
		for (let { node: e, disabled: r } of this.#n.entries) n.add(e), $i(e, "aria-selected", e === this.#n.selected ? "true" : "false"), $i(e, "aria-disabled", r ? "true" : null), $i(e, "tabindex", e === t ? "0" : "-1");
		for (let e of this.#r) if (!n.has(e)) for (let t of qi) e.removeAttribute(t);
		this.#r = n, e !== null && !e.matches(":focus") && e.focus();
	}
	#o(e) {
		return this.#n.entries.find((t) => t.node === e)?.node ?? null;
	}
	#s(e) {
		let t = this.#n.entries;
		for (let n of e.composedPath()) {
			let e = t.find((e) => e.node === n);
			if (e !== void 0) return e.node;
		}
		return null;
	}
	#c(e) {
		return this.#n.entries.find((t) => t.node === e)?.disabled === !0;
	}
	#l(e) {
		let t = this.#n.select(e);
		this.#a(null), t && this.#u("change", this.#n.value);
	}
	#u(e, t) {
		this.dispatchEvent(Qi(`ocelle-listbox-${e}`, t));
	}
	#d(e, t) {
		this.#c(e) || (t === "Enter" && e === this.#n.selected ? this.#u("activate", e.value) : this.#l(e));
	}
	#f = (e) => {
		let t = this.#o(e.target);
		t !== null && (this.#n.focusIn(t), this.#a(null));
	};
	#p = (e) => {
		let t = this.#o(e.target);
		t !== null && this.#n.focusOut(t, e.relatedTarget) && queueMicrotask(() => {
			this.#a(this.#n.afterBlur(Xi()));
		});
	};
	#m = (e) => {
		let t = this.#s(e);
		(e.composedPath()[0] === this.renderRoot.querySelector("[part=\"list\"]") || t !== null && this.#c(t)) && e.preventDefault();
	};
	#h = (e) => {
		let t = this.#s(e);
		t !== null && !this.#c(t) && this.#l(t);
	};
	#g = (e) => {
		let t = this.#s(e);
		t !== null && !this.#c(t) && this.#u("activate", t.value);
	};
};
function Yi(e) {
	return e.map((e) => [...e.removedNodes].filter((e) => e instanceof Hi));
}
function Xi() {
	let e = document.activeElement;
	return e === null || e === document.body;
}
function Zi(e, t) {
	e.role = t;
}
function Qi(e, t) {
	return new CustomEvent(e, {
		detail: { value: t },
		bubbles: !0,
		composed: !0
	});
}
function $i(e, t, n) {
	e.getAttribute(t) !== n && (n === null ? e.removeAttribute(t) : e.setAttribute(t, n));
}
P("ocelle-listbox", Ji), P("ocelle-metric", class extends j {
	static properties = {
		label: {
			type: String,
			reflect: !0
		},
		displayValue: {
			type: String,
			reflect: !0,
			attribute: "display-value"
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "layout"];
	}
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .metric {
      margin: 0;
      font-family: var(--ocelle-font-sans);
    }

    dt,
    dd {
      margin: 0;
      overflow-wrap: break-word;
    }

    dt {
      position: relative;
      font-size: var(--ocelle-font-size-eyebrow);
      font-weight: var(--ocelle-font-weight-eyebrow);
      letter-spacing: var(--ocelle-tracking-eyebrow);
    }

    .eyebrow {
      text-transform: uppercase;
    }

    .written {
      position: absolute;
      inline-size: 0;
      block-size: 0;
      overflow: hidden;
      white-space: nowrap;
    }

    dd {
      min-block-size: 1lh;
      font-variant-numeric: var(--ocelle-figures);
    }

    .layout-row .pair {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: var(--ocelle-space-2);
    }

    .layout-row .pair > * {
      min-inline-size: 0;
    }

    .layout-row dd::before {
      content: "";
      display: inline-block;
    }

    @media not (forced-colors: active) {
      .eyebrow {
        color: var(--ocelle-color-eyebrow);
      }

      dd {
        color: var(--ocelle-color-ink);
      }
    }
  `;
	get layout() {
		return this.getAttribute("layout") === "row" ? "row" : "stack";
	}
	set layout(e) {
		this.setAttribute("layout", e);
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	render() {
		let e = this.label ?? "";
		return D`<dl class="metric layout-${this.layout}"><div class="pair"><dt part="label"><span class="eyebrow" aria-hidden="true">${e}</span><span class="written">${e}</span></dt><dd part="value">${this.displayValue ?? ""}</dd></div></dl>`;
	}
}), P("ocelle-nav-pill", class extends j {
	static properties = {
		label: {},
		items: { attribute: !1 }
	};
	static styles = o`
    :host {
      display: block;
      min-inline-size: 0;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-1);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      min-inline-size: 0;
      max-inline-size: 100%;
    }

    a {
      display: grid;
      align-content: center;
      box-sizing: border-box;
      min-block-size: var(--ocelle-target-min);
      padding-inline: var(--ocelle-space-3);
      padding-block: var(--ocelle-space-1);
      border-radius: var(--ocelle-radius-2);
      color: var(--ocelle-color-link);
      font-weight: var(--ocelle-font-weight-regular);
      overflow-wrap: anywhere;
      text-decoration: none;
    }

    a:hover {
      color: var(--ocelle-color-link-hover);
      background: var(--ocelle-color-hover-bg);
      text-decoration: underline;
    }

    [aria-current="page"] {
      color: var(--ocelle-color-ink);
      background: var(--ocelle-color-accent-low);
      font-weight: var(--ocelle-font-weight-strong);
      text-decoration: underline;
    }

    a:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      a,
      a:hover,
      [aria-current="page"] {
        color: LinkText;
      }

      a:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	constructor() {
		super(), this.label = "Navigation", this.items = [];
	}
	render() {
		let e = this.items.flatMap((e) => {
			let t = M(e.href, this.baseURI);
			return t === void 0 ? [] : [{
				...e,
				href: t
			}];
		});
		if (e.length === 0) return A;
		let t = e.findIndex((e) => e.current === !0);
		return D`<nav aria-label=${R(this.label, null) ?? "Navigation"}>
      <ol role="list" part="list">
        ${e.map(({ href: e, label: n }, r) => D`
          <li><a part="link" href=${e} aria-current=${r === t ? "page" : A}>${n}</a></li>
        `)}
      </ol>
    </nav>`;
	}
});
// src/ocelle-notice.ts
var ea = [
	"info",
	"success",
	"warning",
	"danger",
	"neutral"
];
function ta(e) {
	let t = e?.trim().split(/\s/)[0]?.toLowerCase();
	return t === "alert" || t === "status" ? t : null;
}
function na(e) {
	if (e instanceof Text) return e.data;
	if (!(e instanceof Element) || e.hasAttribute("hidden") || e.getAttribute("aria-hidden") === "true") return "";
	let t = e.localName;
	if (t === "script" || t === "style" || t === "template") return "";
	if (t === "ocelle-icon") {
		let t = e.label;
		return ` ${typeof t == "string" ? t : e.getAttribute("label") ?? ""} `;
	}
	return t === "img" ? ` ${e.getAttribute("alt") ?? ""} ` : [...e.childNodes].map(na).join("");
}
P("ocelle-notice", class extends j {
	static properties = {
		tone: {
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		},
		size: {
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		},
		announce: {
			type: Boolean,
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		}
	};
	static get observedAttributes() {
		return [
			...super.observedAttributes,
			"role",
			"hidden"
		];
	}
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .box {
      color: var(--ocelle-color-ink);
      border-radius: var(--ocelle-radius-row);
      padding-block: var(--ocelle-space-3);
      padding-inline: var(--ocelle-space-4);
      overflow-wrap: anywhere;
    }

    [part="heading"] {
      font-weight: var(--ocelle-font-weight-strong);
      font-size: var(--ocelle-font-size-subhead);
      line-height: var(--ocelle-line-height-tight);
      margin-block-end: var(--ocelle-space-2);
    }

    [part="heading"][hidden] {
      display: none;
    }

    .announcer {
      position: absolute;
      inline-size: var(--ocelle-border-width);
      block-size: var(--ocelle-border-width);
      margin: calc(-1 * var(--ocelle-border-width));
      padding: 0;
      border: 0;
      overflow: hidden;
      color: transparent;
      forced-color-adjust: none;
      white-space: nowrap;
    }

    @media not (forced-colors: active) {
      .size-compact {
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
      }

      .size-compact [part="heading"] {
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-compact);
        margin-block-end: var(--ocelle-space-1);
      }

      .tone-info {
        background-color: var(--ocelle-color-info-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-info);
      }

      .tone-success {
        background-color: var(--ocelle-color-success-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-success);
      }

      .tone-warning {
        background-color: var(--ocelle-color-warning-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-warning);
      }

      .tone-danger {
        background-color: var(--ocelle-color-danger-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-danger);
      }

      .tone-neutral {
        background-color: var(--ocelle-color-neutral-bg);
        border-inline-start: var(--ocelle-bar-width) solid var(--ocelle-color-neutral);
      }
    }

    @media (forced-colors: active) {
      .box {
        border: var(--ocelle-border-width) solid CanvasText;
        border-inline-start-width: var(--ocelle-bar-width);
        background-color: Canvas;
        color: CanvasText;
      }
    }
  `;
	internals;
	announcer;
	pending = "none";
	moving = !1;
	upgraded;
	#e = !1;
	constructor() {
		super(), this.upgraded = Ue(), this.internals = this.attachInternals(), this.setupInternals(), this.announcer = this.createAnnouncer(() => this.reading()), new MutationObserver((e) => {
			this.mutated(e);
		}).observe(this, {
			childList: !0,
			characterData: !0,
			attributes: !0,
			subtree: !0
		});
	}
	get tone() {
		let e = this.getAttribute("tone");
		return ea.find((t) => t === e) ?? "info";
	}
	set tone(e) {
		this.reflect("tone", e, this.tone);
	}
	get size() {
		return this.getAttribute("size") === "compact" ? "compact" : "regular";
	}
	set size(e) {
		this.reflect("size", e, this.size);
	}
	get announce() {
		return this.hasAttribute("announce");
	}
	set announce(e) {
		this.toggleAttribute("announce", e);
	}
	reflect(e, t, n) {
		let r = this.getAttribute(e);
		t == null ? this.removeAttribute(e) : t !== r && (r !== null || t !== n) && this.setAttribute(e, t);
	}
	setupInternals() {
		this.internals.ariaLive = "off";
	}
	createAnnouncer(e) {
		return new ai(e);
	}
	liveRole() {
		return ta(this.getAttribute("role"));
	}
	isLive() {
		return this.announce || this.liveRole() !== null;
	}
	politeness() {
		let e = this.liveRole();
		return e === null ? this.tone === "warning" || this.tone === "danger" ? "assertive" : "polite" : e === "alert" ? "assertive" : "polite";
	}
	headings() {
		return [...this.children].filter((e) => e.getAttribute("slot") === "heading");
	}
	headingPresent() {
		return V(this.headings().map((e) => e.textContent).join("")) !== "";
	}
	text() {
		return `${this.headingPresent() ? this.headings().map(na).join(" ") : ""} ${[...this.childNodes].filter((e) => !(e instanceof Element) || !e.hasAttribute("slot") || e.getAttribute("slot") === "").map(na).join("")}`;
	}
	reading() {
		return {
			text: this.text(),
			politeness: this.politeness()
		};
	}
	syncLive() {
		this.announcer.live(this.isLive() ? this.politeness() : "off");
	}
	isFirstLoad() {
		return this.upgraded || $r() === "loading";
	}
	isMove() {
		return this.moving;
	}
	startMove() {
		this.moving = !0;
	}
	endMove() {
		this.moving = !1, !this.isConnected && (this.pending = "none", this.announcer.cancel());
	}
	connectedCallback() {
		super.connectedCallback(), this.onConnect();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.startMove(), ii(() => {
			this.endMove();
		});
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate(), t !== n && this.#e && this.isConnected && (e === "hidden" ? this.onHidden(n !== null) : e === "role" ? this.onRole(t) : e === "tone" ? this.onTone() : e === "announce" && this.onAnnounce());
	}
	mutated(e) {
		e.every((e) => e.type === "attributes" && e.target === this) || (this.requestUpdate(), this.onContent());
	}
	onConnect() {
		if (this.isMove()) return;
		let e = !this.#e;
		this.#e = !0, this.announcer.shown(), e && this.isFirstLoad() ? this.announcer.takeBaseline() : this.isLive() && !this.hidden && (this.liveRole() === "alert" ? this.alertPath("insertion") : this.announcer.trigger(!0));
	}
	onHidden(e) {
		e ? (this.pending = "none", this.announcer.cancel()) : (this.announcer.shown(), this.isLive() && (this.liveRole() === "alert" ? this.alertPath("insertion") : this.announcer.trigger(!0)));
	}
	onRole(e) {
		let t = ta(e), n = this.liveRole();
		this.announce || t !== null ? this.isLive() ? t === n || this.hidden || (n === "alert" ? this.alertPath("role") : this.pending === "none" ? this.announcer.samePoliteness(this.politeness()) || this.announcer.trigger(!1) : this.leaveAlert()) : this.stopLive() : this.becameLive();
	}
	onTone() {
		this.isLive() && !this.hidden && (this.announcer.samePoliteness(this.politeness()) || this.announcer.trigger(!1));
	}
	onAnnounce() {
		this.liveRole() === null && (this.announce ? this.becameLive() : this.stopLive());
	}
	onContent() {
		this.#e && this.isLive() && !this.hidden && (this.announcer.sameText(this.text()) || this.announcer.trigger(!1));
	}
	becameLive() {
		this.announcer.takeBaseline(), this.liveRole() === "alert" && (this.pending = "live", this.postAlertStep());
	}
	stopLive() {
		this.pending = "none", this.announcer.cancel();
	}
	alertPath(e) {
		this.announcer.alert(), this.pending = e, this.postAlertStep();
	}
	postAlertStep() {
		ii(() => {
			this.alertStep();
		});
	}
	alertStep() {
		this.pending !== "none" && (this.pending = "none", this.announcer.takeBaseline());
	}
	leaveAlert() {
		let e = this.pending;
		this.pending = "none", e === "insertion" ? this.announcer.trigger(!0) : e === "live" ? this.announcer.takeBaseline() : this.announcer.trigger(!1);
	}
	updated(e) {
		super.updated(e), this.syncLive();
	}
	render() {
		return D`<div class="box tone-${this.tone} size-${this.size}"
      ><div part="heading" ?hidden=${!this.headingPresent()}><slot name="heading"></slot></div
      ><div part="body"><slot></slot></div
    ></div>${this.announcer.region}`;
	}
});
// src/ocelle-page-header.ts
function ra(e) {
	return e ? "empty" : A;
}
P("ocelle-page-header", class extends j {
	static properties = { size: {
		type: String,
		reflect: !0
	} };
	static styles = o`
    :host {
      display: block;
      box-sizing: border-box;
      padding-block: var(--ocelle-space-4);
      padding-inline: var(--ocelle-space-6);
      border-block-end: var(--ocelle-border-width) solid var(--ocelle-color-rule);
    }

    :host([hidden]) {
      display: none;
    }

    .column {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-1);
      overflow-wrap: break-word;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      column-gap: var(--ocelle-space-4);
      row-gap: var(--ocelle-space-2);
    }

    .heading-column {
      display: flex;
      flex: 1 1 min-content;
      flex-direction: column;
      gap: var(--ocelle-space-1);
      min-inline-size: 0;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-2);
    }

    .heading-column.empty + .actions {
      margin-inline-start: auto;
    }

    .empty {
      display: none;
    }

    ::slotted([slot="eyebrow"]),
    ::slotted([slot="description"]) {
      display: block;
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      font-family: var(--ocelle-font-display);
      font-size: var(--ocelle-font-size-2xl);
      font-weight: var(--ocelle-font-weight-display);
      letter-spacing: var(--ocelle-tracking-display);
      line-height: var(--ocelle-line-height-tight);
    }

    :host([size="compact"]) ::slotted([slot="heading"]) {
      font-size: var(--ocelle-font-size-xl);
    }

    ::slotted([slot="eyebrow"]) {
      margin: 0;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-eyebrow);
      font-weight: var(--ocelle-font-weight-eyebrow);
      font-variant-numeric: var(--ocelle-figures);
      letter-spacing: var(--ocelle-tracking-eyebrow);
      line-height: var(--ocelle-line-height-normal);
      text-transform: uppercase;
    }

    ::slotted([slot="description"]) {
      margin-block: 0;
      font-size: var(--ocelle-font-size-md);
    }

    @media not (forced-colors: active) {
      ::slotted([slot="heading"]) {
        color: var(--ocelle-color-ink);
      }

      ::slotted([slot="eyebrow"]) {
        color: var(--ocelle-color-eyebrow);
      }

      ::slotted([slot="description"]) {
        color: var(--ocelle-color-ink-soft);
      }
    }
  `;
	#e = new Nt(this);
	render() {
		let e = (e) => this.#e.empty(e), t = e("heading") && e("description"), n = t && e("actions");
		return D`<div class="column">
      <div class=${ra(e("eyebrow"))}><slot name="eyebrow"></slot></div>
      <div class=${n ? "row empty" : "row"}>
        <div class=${t ? "heading-column empty" : "heading-column"}>
          <div class=${ra(e("heading"))}><slot name="heading"></slot></div>
          <div class=${ra(e("description"))}><slot name="description"></slot></div>
        </div>
        <div class=${e("actions") ? "actions empty" : "actions"}><slot name="actions"></slot></div>
      </div>
    </div>`;
	}
}), P("ocelle-personal-rail", class extends j {
	static properties = {
		label: { type: String },
		orientation: {
			type: String,
			reflect: !0
		},
		dividerAtEnd: {
			type: Boolean,
			reflect: !0,
			attribute: "divider-at-end"
		}
	};
	static styles = o`
    :host {
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      inline-size: var(--ocelle-shell-rail-width);
      min-block-size: 100%;
      align-self: start;
      padding-block: var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-1);
    }

    :host([hidden]) {
      display: none;
    }

    .layout {
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
      gap: var(--ocelle-space-1);
    }

    .group {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--ocelle-space-1);
    }

    .bottom {
      margin-block-start: auto;
    }

    .divider {
      border-block-start: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
    }

    :host([divider-at-end]:not([orientation="horizontal"])) .divider:not(.empty) {
      margin-block-start: auto;
    }

    :host([divider-at-end]:not([orientation="horizontal"])) .divider:not(.empty) + .bottom {
      margin-block-start: 0;
    }

    .empty {
      display: none;
    }

    :host([orientation="horizontal"]) {
      inline-size: 100%;
      min-block-size: auto;
      padding: var(--ocelle-space-2);
    }

    :host([orientation="horizontal"]) .layout {
      flex-direction: row;
    }

    :host([orientation="horizontal"]) .group {
      flex-direction: row;
      flex-wrap: wrap;
      align-self: flex-start;
    }

    :host([orientation="horizontal"]) .primary {
      flex: 1 1 0;
    }

    :host([orientation="horizontal"]) .bottom {
      justify-content: flex-end;
      max-inline-size: 50%;
      margin-block-start: 0;
      margin-inline-start: auto;
    }

    :host([orientation="horizontal"]) .divider {
      border-inline-start: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
    }

    @media not (forced-colors: active) {
      :host {
        background-color: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
      }
    }
  `;
	[Mt] = this.attachInternals();
	#e = new Nt(this);
	constructor() {
		super(), this.dividerAtEnd = !1;
	}
	updated() {
		let e = this[Mt];
		e.role = "navigation", e.ariaLabel = R(this.label, null) ?? null;
	}
	render() {
		let e = !this.#e.empty(""), t = !this.#e.empty("bottom");
		return D`<div class="layout">
      <div class=${I({
			group: !0,
			primary: !0,
			empty: !e
		})}><slot></slot></div>
      <div class=${I({
			divider: !0,
			empty: !(e && t)
		})} aria-hidden="true"></div>
      <div class=${I({
			group: !0,
			bottom: !0,
			empty: !t
		})}><slot name="bottom"></slot></div>
    </div>`;
	}
});
// src/status.ts
var ia = [
	"info",
	"success",
	"warning",
	"danger",
	"neutral"
];
function aa(e) {
	return ia.find((t) => t === e) ?? "neutral";
}
// src/ocelle-pill-tag.ts
var oa = [
	"aria-label",
	"aria-labelledby",
	"aria-describedby",
	"aria-controls",
	"aria-current",
	"aria-pressed",
	"title"
], sa = [
	["aria-controls", "ariaControlsElements"],
	["aria-labelledby", "ariaLabelledByElements"],
	["aria-describedby", "ariaDescribedByElements"]
], ca = o`
  :host {
    display: inline-grid;
    max-inline-size: calc(100% - 2 * (var(--ocelle-focus-offset) + var(--ocelle-focus-width)));
    margin-inline: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width));
  }

  .label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  :host([disabled]) .label {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
`;
function la(e, t) {
	let [n] = t, r = t.at(-1);
	if (n === void 0 || r === void 0) return 0;
	let i = document.createRange();
	i.setStartBefore(n), i.setEndAfter(r);
	let a = i.getBoundingClientRect(), o = e.getBoundingClientRect();
	return getComputedStyle(e).direction === "rtl" ? o.left - a.left : a.right - o.right;
}
var ua = new CSSStyleSheet();
ua.replaceSync(ca.cssText), P("ocelle-pill-tag", class extends j {
	static properties = {
		interactive: {
			type: Boolean,
			reflect: !0
		},
		href: {
			type: String,
			reflect: !0
		},
		disabled: {
			type: Boolean,
			reflect: !0
		},
		label: { type: String }
	};
	static get observedAttributes() {
		return [
			...super.observedAttributes,
			"status",
			"variant",
			"density",
			...Re.observed(oa)
		];
	}
	static styles = [
		o`
      :host {
        display: inline-block;
        max-inline-size: 100%;
      }

      :host([hidden]) {
        display: none;
      }

      .control {
        margin: 0;
        font: inherit;
        text-align: center;
        cursor: pointer;
      }

      :host([disabled]) .control {
        cursor: default;
      }

      .pill {
        --ocelle-icon-size: 1lh;
        display: block;
        padding-block: var(--ocelle-space-1);
        padding-inline: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid transparent;
        border-radius: var(--ocelle-radius-pill);
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-tight);
      }

      .pill:not(.control) {
        inline-size: fit-content;
        max-inline-size: 100%;
        box-sizing: border-box;
      }

      .pill.control {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        min-block-size: var(--ocelle-target-small);
        min-inline-size: var(--ocelle-target-small);
      }

      .density-compact {
        padding-inline: var(--ocelle-space-2);
        font-size: var(--ocelle-font-size-xs);
        line-height: var(--ocelle-line-height-snug);
      }

      .variant-badge {
        font-variant-numeric: var(--ocelle-figures);
      }

      .icon-row {
        max-inline-size: 100%;
      }

      .label {
        min-inline-size: 0;
        white-space: normal;
        overflow-wrap: break-word;
      }

      @media not (forced-colors: active) {
        .status-info {
          color: var(--ocelle-color-info);
        }

        .variant-pill.status-info {
          background-color: var(--ocelle-color-info-bg);
        }

        .variant-badge.status-info {
          border-color: var(--ocelle-color-info);
        }

        .status-success {
          color: var(--ocelle-color-success);
        }

        .variant-pill.status-success {
          background-color: var(--ocelle-color-success-bg);
        }

        .variant-badge.status-success {
          border-color: var(--ocelle-color-success);
        }

        .status-warning {
          color: var(--ocelle-color-warning);
        }

        .variant-pill.status-warning {
          background-color: var(--ocelle-color-warning-bg);
        }

        .variant-badge.status-warning {
          border-color: var(--ocelle-color-warning);
        }

        .status-danger {
          color: var(--ocelle-color-danger);
        }

        .variant-pill.status-danger {
          background-color: var(--ocelle-color-danger-bg);
        }

        .variant-badge.status-danger {
          border-color: var(--ocelle-color-danger);
        }

        .status-neutral {
          color: var(--ocelle-color-neutral);
        }

        .variant-pill.status-neutral {
          background-color: var(--ocelle-color-neutral-bg);
        }

        .variant-badge.status-neutral {
          border-color: var(--ocelle-color-neutral);
        }

        .variant-badge {
          background-color: transparent;
        }

        .control.variant-pill {
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:not([disabled])) .control.variant-pill:is(:hover, :active) {
          border-color: currentColor;
        }

        :host(:not([disabled])) .control.variant-badge.status-info:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-info {
          background-color: var(--ocelle-color-info-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-success:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-success {
          background-color: var(--ocelle-color-success-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-warning:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-warning {
          background-color: var(--ocelle-color-warning-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-danger:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-danger {
          background-color: var(--ocelle-color-danger-bg);
        }

        :host(:not([disabled])) .control.variant-badge.status-neutral:is(:hover, :active),
        :host(:state(pressed):not([disabled])) .control.variant-badge.status-neutral {
          background-color: var(--ocelle-color-neutral-bg);
        }

        :host(:not([disabled])) .control:active,
        :host(:state(pressed):not([disabled])) .control {
          box-shadow: inset 0 0 0 var(--ocelle-bar-width) currentColor;
        }

        :host([disabled]) .control {
          background-color: var(--ocelle-color-disabled-bg);
          border-color: var(--ocelle-color-disabled-ink);
          color: var(--ocelle-color-disabled-ink);
        }
      }
    `,
		We,
		Ve,
		o`
      @media (forced-colors: active) {
        :host([disabled]) .control {
          color: GrayText;
          border-color: GrayText;
        }

        :host(:state(pressed):not([disabled])) .control {
          background-color: Highlight;
          color: HighlightText;
          border-color: Highlight;
        }
      }
    `
	];
	#e = new Re(this, oa, () => {
		this.#h();
	});
	#t = {
		"aria-controls": [],
		"aria-labelledby": [],
		"aria-describedby": []
	};
	#n = this.attachInternals();
	#r;
	#i = !1;
	#a = !1;
	#o = !1;
	#s = "";
	#c = !1;
	#l;
	#u;
	#d;
	#f = new MutationObserver(() => {
		this.#_();
	});
	constructor() {
		super(), this.interactive = !1, this.disabled = !1, this.#r = this.#p(), Be(this, () => this.#g(), () => Le(this.disabled, !1) === "available", () => this.#p() !== "static"), this.#f.observe(this, {
			characterData: !0,
			childList: !0,
			subtree: !0
		});
	}
	get status() {
		return aa(this.getAttribute("status"));
	}
	set status(e) {
		this.setAttribute("status", e);
	}
	get variant() {
		return this.getAttribute("variant") === "badge" ? "badge" : "pill";
	}
	set variant(e) {
		this.setAttribute("variant", e);
	}
	get density() {
		return this.getAttribute("density") === "compact" ? "compact" : "default";
	}
	set density(e) {
		this.setAttribute("density", e);
	}
	focus(e) {
		this.#g()?.focus(e);
	}
	click() {
		let e = this.#g();
		e === null ? super.click() : e.click();
	}
	attributeChangedCallback(e, t, n) {
		e === "interactive" || e === "href" ? this.#m() : this.#p() !== "static" && this.#e.handle(e, n), super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	connectedCallback() {
		this.#a || (this.#a = !0, this.#p() === "static" ? this.#e.adoptMirrors() : this.#e.connected()), this.#h(), this.requestUpdate(), super.connectedCallback();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#S();
	}
	#p() {
		return M(this.getAttribute("href"), document.baseURI) === void 0 ? this.hasAttribute("interactive") ? "button" : "static" : "link";
	}
	#m() {
		let e = this.#p(), t = this.#r;
		this.#r = e, t !== e && (t === "static" ? this.#e.capture() : e === "static" ? this.#e.release() : this.#i = this.#g()?.matches(":focus") === !0);
	}
	#h() {
		for (let [e] of sa) this.#t[e] = ze(this, this.#e.get(e));
	}
	#g() {
		return this.shadowRoot?.querySelector(".control") ?? null;
	}
	#_() {
		let e = (this.renderRoot.querySelector(".label slot")?.assignedNodes({ flatten: !0 }) ?? []).map((e) => e.textContent).join("").trim() !== "";
		e !== this.#o && (this.#o = e, this.requestUpdate());
	}
	#v(e) {
		this.#p() !== "static" && e.stopPropagation();
	}
	#y(e) {
		this.#v(e), this.#_(), this.#b();
	}
	#b() {
		let e = this.renderRoot.querySelector(".label"), t = e?.querySelector("slot")?.assignedNodes({ flatten: !0 }) ?? [], n = t.map((e) => e.textContent).join("").replace(/\s+/g, " ").trim(), r = !this.disabled && (e === null ? 0 : la(e, t)) > 0;
		(n !== this.#s || r !== this.#c) && (this.#s = n, this.#c = r, this.requestUpdate());
	}
	#x() {
		let e = this.renderRoot.querySelector(".label");
		this.#d ??= new MutationObserver(() => {
			this.#b();
		}), this.#d.observe(this, {
			characterData: !0,
			childList: !0,
			subtree: !0
		}), this.#l ??= new ResizeObserver(() => {
			this.#b();
		}), e !== null && e !== this.#u && (this.#l.disconnect(), this.#l.observe(e), this.#u = e), this.#b();
	}
	#S() {
		this.#l?.disconnect(), this.#d?.disconnect(), this.#u = void 0;
	}
	#C(e) {
		Le(this.disabled, !1) === "available" && (this.#p() === "link" && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) || this.dispatchEvent(new CustomEvent("ocelle-pill-tag-activate", {
			bubbles: !0,
			composed: !0,
			cancelable: !0,
			detail: {}
		})) || e.preventDefault());
	}
	#w() {
		if (this.#t["aria-labelledby"].length > 0) return;
		let e = this.label?.trim() ?? "";
		return this.#e.get("aria-label") ?? (e === "" ? void 0 : e);
	}
	#T() {
		let e = this.#e.get("aria-current");
		return e === "false" ? void 0 : e;
	}
	render() {
		let e = this.#p(), t = `pill status-${this.status} variant-${this.variant} density-${this.density}`, n = D`<span class=${this.#o ? "icon-row" : "icon-row bare"}><span class="icon-slot"><slot name="icon" @slotchange=${this.#v}></slot></span><span class="label"><slot @slotchange=${this.#y}></slot></span></span>`;
		if (e === "static") return D`<span part="pill" class=${t}>${n}</span>`;
		let r = (e) => this.#e.get(e) ?? A;
		if (e === "link") {
			let e = Le(this.disabled, !1) === "available";
			return this.#E(D`<a part="pill control" class="control ${t}" href=${e ? M(this.getAttribute("href"), document.baseURI) ?? A : A} role=${e ? A : "link"} aria-disabled=${e ? A : "true"} aria-label=${this.#w() ?? A} aria-current=${this.#T() ?? A} title=${r("title")} @click=${this.#C}>${n}</a>`);
		}
		return this.#E(D`<button part="pill control" class="control ${t}" type="button" ?disabled=${this.disabled} aria-label=${this.#w() ?? A} aria-current=${this.#T() ?? A} aria-pressed=${r("aria-pressed")} title=${r("title")} @click=${this.#C}>${n}</button>`);
	}
	#E(e) {
		return D`<ocelle-tooltip text=${this.#s} ?disabled=${!this.#c}>${e}</ocelle-tooltip>`;
	}
	updated() {
		let e = this.#p(), t = this.#g();
		if (t !== null) for (let [e, n] of sa) {
			let r = this.#t[e];
			t[n] = r.length === 0 ? null : r;
		}
		let n = [["pressed", e === "button" && this.#e.get("aria-pressed") === "true"], ["current", this.#T() !== void 0]];
		for (let [e, t] of n) t ? this.#n.states.add(e) : this.#n.states.delete(e);
		let r = this.renderRoot, i = r.adoptedStyleSheets.includes(ua);
		e !== "static" && !i && (r.adoptedStyleSheets = [...r.adoptedStyleSheets, ua]), e === "static" && i && (r.adoptedStyleSheets = r.adoptedStyleSheets.filter((e) => e !== ua)), e === "static" ? this.#S() : this.#x(), this.#i && (this.#i = !1, queueMicrotask(() => {
			this.#g()?.focus();
		}));
	}
});
// src/ocelle-progress.ts
var da = Symbol.for("ocelle.progress.sweepStart");
function fa() {
	let e = document, t = e[da] ?? {
		start: null,
		bars: /* @__PURE__ */ new Set()
	};
	return e[da] = t, t;
}
function pa(e) {
	return typeof e == "string" ? e.trim() === "" ? void 0 : pa(Number(e)) : typeof e == "number" && Number.isFinite(e) ? e : void 0;
}
var ma = { fromAttribute: (e) => pa(e) };
function ha(e) {
	return e.role = "progressbar", e.ariaValueMin = "0", e;
}
function ga(e) {
	return e === null || e === "" ? void 0 : e;
}
P("ocelle-progress", class extends j {
	static properties = {
		value: {
			attribute: "value",
			converter: ma
		},
		max: {
			attribute: "max",
			converter: ma
		},
		valueText: { attribute: "value-text" },
		label: {},
		showLabel: {
			type: Boolean,
			attribute: "show-label"
		},
		size: { reflect: !0 },
		ground: { reflect: !0 }
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--ocelle-space-2);
    }

    .track {
      position: relative;
      overflow: clip;
      order: 1;
      flex: 1 1 100%;
      min-inline-size: var(--ocelle-measure-cell);
      block-size: var(--ocelle-space-2);
      border-radius: var(--ocelle-radius-1);
      background-color: var(--ocelle-color-inset);
      box-shadow: 0 0 0 var(--ocelle-border-width) var(--ocelle-color-control-border);
    }

    .fill {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      background-color: var(--ocelle-color-accent);
      box-shadow: inset 0 0 0 var(--ocelle-border-width) var(--ocelle-color-accent-strong);
    }

    .fill.indeterminate {
      inset-inline-start: 30%;
      inline-size: 40%;
      animation-name: ocelle-progress-sweep;
      animation-duration: calc(var(--ocelle-motion-base) * 7);
      animation-timing-function: var(--ocelle-easing-standard);
      animation-iteration-count: 3;
      animation-fill-mode: none;
    }

    :host(:dir(rtl)) .fill.indeterminate {
      animation-name: ocelle-progress-sweep-rtl;
    }

    @keyframes ocelle-progress-sweep {
      from {
        transform: translateX(-175%);
      }

      to {
        transform: translateX(175%);
      }
    }

    @keyframes ocelle-progress-sweep-rtl {
      from {
        transform: translateX(175%);
      }

      to {
        transform: translateX(-175%);
      }
    }

    :host([size="compact"]) .row {
      flex-wrap: nowrap;
      align-items: center;
    }

    :host([size="compact"]) .track {
      order: 0;
      flex: 1 1 0;
      block-size: var(--ocelle-space-1);
    }

    [part="label"],
    [part="value-text"] {
      font-size: var(--ocelle-font-size-sm);
      font-variant-numeric: var(--ocelle-figures);
    }

    [part="value-text"] {
      flex: none;
      margin-inline-start: auto;
    }

    @media (prefers-reduced-motion: reduce) {
      .fill.indeterminate {
        animation: none;
      }
    }

    @media not (forced-colors: active) {
      :host([ground="tinted"]) .track {
        box-shadow: 0 0 0 var(--ocelle-border-width) var(--ocelle-color-accent-strong);
      }

      [part="label"] {
        color: var(--ocelle-color-ink);
      }

      [part="value-text"] {
        color: var(--ocelle-color-ink-muted);
      }
    }

    @media (forced-colors: active) {
      .track {
        outline: var(--ocelle-border-width) solid CanvasText;
        background-color: Canvas;
      }

      .fill {
        forced-color-adjust: none;
        background-color: Highlight;
        box-shadow: none;
      }
    }
  `;
	#e = ha(this.attachInternals());
	get #t() {
		let e = pa(this.max);
		return e !== void 0 && e > 0 ? e : 100;
	}
	get #n() {
		let e = pa(this.value);
		return e === void 0 ? void 0 : Math.min(Math.max(e, 0), this.#t);
	}
	connectedCallback() {
		super.connectedCallback(), this.#n === void 0 && this.#r();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#i();
	}
	#r() {
		let e = fa();
		e.bars.add(this);
		for (let t of this.renderRoot.querySelector(".fill")?.getAnimations() ?? []) e.start ??= document.timeline.currentTime, t.startTime = e.start;
	}
	#i() {
		let e = fa();
		e.bars.delete(this), requestAnimationFrame(() => {
			if (e.bars.size > 0) return;
			let t = document;
			t[da] === e && Reflect.deleteProperty(t, da);
		});
	}
	#a = () => {
		this.#r();
	};
	updated() {
		let e = this.#n, t = this.#t;
		this.#e.ariaValueMax = String(t), this.#e.ariaValueNow = e === void 0 ? null : String(e), this.#e.ariaValueText = e === void 0 ? null : ga(this.valueText) ?? null, this.#e.ariaLabel = ga(this.label) ?? null;
		let n = this.renderRoot.querySelector(".fill");
		e === void 0 ? (n?.style.removeProperty("inline-size"), this.isConnected && this.#r()) : (n?.style.setProperty("inline-size", `${String(e / t * 100)}%`), this.#i());
	}
	render() {
		let e = this.#n !== void 0, t = ga(this.label), n = ga(this.valueText), r = this.showLabel === !0;
		return D`<div class="row">
      ${r && t !== void 0 ? D`<span part="label" aria-hidden="true">${t}</span>` : A}
      <div part="track" class="track"><div part="fill" class=${e ? "fill" : "fill indeterminate"} @animationstart=${this.#a}></div></div>
      ${r && e && n !== void 0 ? D`<span part="value-text" aria-hidden="true">${n}</span>` : A}
    </div>`;
	}
}), P("ocelle-scroller", class extends j {
	static properties = { label: { type: String } };
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = [o`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none;
      }
    `, mr];
	#e = new yr(this, { box: () => this.renderRoot.querySelector(".region-box") });
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	render() {
		return D`<div class="region-frame"><div class="region-box" data-fade=${B(this.#e.fadeAttribute)}><div class="region-track"><slot></slot></div></div><div class="region-ring" aria-hidden="true"></div><div class="region-edge start" aria-hidden="true"></div><div class="region-edge end" aria-hidden="true"></div></div>`;
	}
	updated() {
		this.#e.setLabel(this.label);
	}
});
// src/ocelle-section-header.ts
function _a(e) {
	return e ? "empty" : A;
}
P("ocelle-section-header", class extends j {
	static properties = {
		size: {
			type: String,
			reflect: !0
		},
		variant: {
			type: String,
			reflect: !0
		}
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    .column {
      display: flex;
      flex-direction: column;
      gap: var(--ocelle-space-1);
      overflow-wrap: break-word;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      column-gap: var(--ocelle-space-4);
      row-gap: var(--ocelle-space-2);
    }

    .heading-column {
      display: flex;
      flex: 1 1 min-content;
      flex-direction: column;
      gap: var(--ocelle-space-1);
      min-inline-size: 0;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ocelle-space-2);
    }

    .heading-column.empty + .actions {
      margin-inline-start: auto;
    }

    .empty {
      display: none;
    }

    ::slotted([slot="heading"]),
    ::slotted([slot="eyebrow"]),
    ::slotted([slot="description"]) {
      display: block;
    }

    ::slotted([slot="heading"]) {
      margin: 0;
      font-family: var(--ocelle-font-display);
      font-size: var(--ocelle-font-size-lg);
      font-weight: var(--ocelle-font-weight-strong);
      line-height: var(--ocelle-line-height-tight);
    }

    .compact ::slotted([slot="heading"]) {
      font-size: var(--ocelle-font-size-subhead);
    }

    ::slotted([slot="eyebrow"]),
    :host([variant="eyebrow"]) ::slotted([slot="heading"]) {
      margin: 0;
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-eyebrow);
      font-weight: var(--ocelle-font-weight-eyebrow);
      font-variant-numeric: var(--ocelle-figures);
      letter-spacing: var(--ocelle-tracking-eyebrow);
      line-height: var(--ocelle-line-height-normal);
      text-transform: uppercase;
    }

    ::slotted([slot="description"]) {
      margin-block: 0;
      font-size: var(--ocelle-font-size-sm);
    }

    @media not (forced-colors: active) {
      ::slotted([slot="heading"]) {
        color: var(--ocelle-color-ink);
      }

      ::slotted([slot="eyebrow"]),
      :host([variant="eyebrow"]) ::slotted([slot="heading"]) {
        color: var(--ocelle-color-eyebrow);
      }

      ::slotted([slot="description"]) {
        color: var(--ocelle-color-ink-muted);
      }
    }
  `;
	#e = new Nt(this);
	#t = !1;
	connectedCallback() {
		super.connectedCallback(), this.requestUpdate();
	}
	willUpdate() {
		this.#t = this.size === "compact" || this.size !== "regular" && or(this);
	}
	render() {
		let e = this.variant === "eyebrow", t = (e) => this.#e.empty(e), n = t("heading") && (e || t("description")), r = t("heading") && t("description") && t("actions");
		return D`<div class="column">
      ${e ? A : D`<div class=${_a(t("eyebrow"))}><slot name="eyebrow"></slot></div>`}
      <div class=${r ? "row empty" : this.#t ? "row compact" : "row"}>
        <div class=${n ? "heading-column empty" : "heading-column"}>
          <div class=${_a(t("heading"))}><slot name="heading"></slot></div>
          ${e ? A : D`<div class=${_a(t("description"))}><slot name="description"></slot></div>`}
        </div>
        <div class=${t("actions") ? "actions empty" : "actions"}><slot name="actions"></slot></div>
      </div>
    </div>`;
	}
});
// src/ocelle-segment.ts
var va = class extends j {
	static properties = {
		disabled: {
			type: Boolean,
			reflect: !0
		},
		value: {
			type: String,
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		}
	};
	static styles = [We, o`
      :host {
        display: flex;
        position: relative;
        flex: 0 1 auto;
        align-items: center;
        box-sizing: border-box;
        min-inline-size: 0;
        min-block-size: var(--ocelle-target-min);
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid;
        border-radius: var(--ocelle-radius-2);
        color: var(--ocelle-color-ink);
        overflow-wrap: anywhere;
        cursor: default;
        outline: none;
      }

      :host([hidden]) {
        display: none;
      }

      .icon-row {
        min-inline-size: 0;
      }

      .label {
        min-inline-size: 0;
      }

      slot:not([name])::slotted(*) {
        inline-size: auto !important;
        block-size: auto !important;
        flex: initial !important;
      }

      :host([aria-pressed="true"]:not(:state(joined))) {
        border-width: var(--ocelle-bar-width);
        padding-block: calc(var(--ocelle-space-2) - var(--ocelle-bar-width) + var(--ocelle-border-width));
        padding-inline: calc(var(--ocelle-space-3) - var(--ocelle-bar-width) + var(--ocelle-border-width));
      }

      :host(:state(joined)) {
        margin-block-start: calc(-1 * var(--ocelle-border-width));
        margin-inline-start: calc(-1 * var(--ocelle-border-width));
        border-radius: 0;
      }

      :host(:state(joined):state(row-start)) {
        border-start-start-radius: var(--ocelle-radius-2);
        border-end-start-radius: var(--ocelle-radius-2);
      }

      :host(:state(joined):state(row-end)) {
        border-start-end-radius: var(--ocelle-radius-2);
        border-end-end-radius: var(--ocelle-radius-2);
      }

      :host(:state(joined)[aria-pressed="true"])::before {
        content: "";
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0;
        border-block-end: var(--ocelle-bar-width) solid;
        pointer-events: none;
      }

      :host([aria-pressed="true"]),
      :host(:hover:not([aria-disabled="true"])) {
        z-index: 1;
      }

      :host(:focus-visible)::after {
        content: "";
        position: absolute;
        inset: calc(-1 * (var(--ocelle-focus-width) + var(--ocelle-focus-offset) + var(--ocelle-border-width)));
        border: var(--ocelle-focus-width) solid;
        pointer-events: none;
        z-index: 2;
      }

      :host([aria-pressed="true"]:not(:state(joined)):focus-visible)::after {
        inset: calc(-1 * (var(--ocelle-focus-width) + var(--ocelle-focus-offset) + var(--ocelle-bar-width)));
      }

      :host([aria-pressed="true"]:focus-visible),
      :host(:hover:not([aria-disabled="true"]):focus-visible) {
        z-index: 2;
      }

      @media not (forced-colors: active) {
        :host {
          border-color: var(--ocelle-color-control-border);
        }

        :host([aria-pressed="true"]) {
          background: var(--ocelle-color-accent-low);
          border-color: var(--ocelle-color-accent-strong);
        }

        :host(:hover:not([aria-disabled="true"])) {
          background: var(--ocelle-color-hover-bg);
          border-color: var(--ocelle-color-accent-strong);
        }

        :host([aria-disabled="true"]) {
          color: var(--ocelle-color-disabled-ink);
        }

        :host(:state(joined)[aria-pressed="true"])::before {
          border-block-end-color: var(--ocelle-color-accent-strong);
        }

        :host(:focus-visible)::after {
          border-color: var(--ocelle-color-focus);
        }
      }

      @media (forced-colors: active) {
        :host {
          border-color: ButtonBorder;
        }

        :host([aria-pressed="true"]:not(:state(joined))) {
          forced-color-adjust: none;
          border-color: Highlight;
          color: ButtonText;
          background: ButtonFace;
        }

        :host(:state(joined)[aria-pressed="true"])::before {
          forced-color-adjust: none;
          border-block-end-color: Highlight;
        }

        :host(:focus-visible)::after {
          forced-color-adjust: none;
          border-color: Highlight;
        }
      }
    `];
	#e = Sr(this);
	#t = new wi();
	constructor() {
		super(), this.disabled = !1;
	}
	get value() {
		let e = [...this.parentElement?.children ?? []].filter((e) => e.localName === this.localName);
		return Ti(this.getAttribute("value"), e.indexOf(this));
	}
	set value(e) {
		this.setAttribute("value", e);
	}
	attributeChangedCallback(e, t, n) {
		e !== "value" && super.attributeChangedCallback(e, t, n);
	}
	connectedCallback() {
		super.connectedCallback(), this.#e.role = this.parentElement?.localName === "ocelle-segmented-choice" ? "button" : null;
	}
	[Cr](e) {
		let { states: t } = this.#e;
		for (let [n, r] of [
			["joined", e !== null],
			["row-start", e?.start === !0],
			["row-end", e?.end === !0]
		]) r ? t.add(n) : t.delete(n);
	}
	render() {
		return D`<span class="icon-row"><span class="icon-slot" aria-hidden="true"><slot name="icon" @slotchange=${this.#t.slotChanged}></slot></span><span class="label"><slot></slot></span></span>`;
	}
};
P("ocelle-segment", va);
// src/ocelle-segmented-choice.ts
var ya = [
	"aria-pressed",
	"aria-disabled",
	"tabindex"
], ba = class extends j {
	static properties = {
		label: { type: String },
		joined: {
			type: Boolean,
			reflect: !0
		},
		value: {
			type: String,
			noAccessor: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      gap: var(--ocelle-space-2);
    }

    :host([hidden]) {
      display: none;
    }

    :host([joined]) {
      gap: 0;
      padding-block-start: var(--ocelle-border-width);
      padding-inline-start: var(--ocelle-border-width);
    }
  `;
	#e = Sr(this);
	#t = new MutationObserver((e) => {
		this.#o(this.#r.delivered(Ca(e), wa()));
	});
	#n = new ResizeObserver(() => {
		this.#c();
	});
	#r = new Vi("segments", {
		read: () => this.#a().map((e, t) => ({
			node: e,
			value: Ti(e.getAttribute("value"), t),
			disabled: e.hasAttribute("disabled")
		})),
		take: () => Ca(this.#t.takeRecords())
	});
	#i = /* @__PURE__ */ new Set();
	constructor() {
		super(), this.joined = !1, xa(this.#e, "toolbar"), new Ki(this, {
			axis: "both",
			wrap: !0,
			children: () => this.#r.entries.map((e) => e.node),
			enabled: (e) => !e.hasAttribute("disabled"),
			choose: (e) => {
				this.#f(e);
			}
		}), this.addEventListener("focusin", this.#p, { capture: !0 }), this.addEventListener("focusout", this.#m, { capture: !0 }), this.addEventListener("mousedown", this.#h), this.addEventListener("click", this.#g);
	}
	get value() {
		return this.#r.value;
	}
	set value(e) {
		this.#o(this.#r.set(e, wa()));
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	connectedCallback() {
		super.connectedCallback(), this.#t.observe(this, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: ["value", "disabled"]
		}), this.#o(this.#r.batch());
	}
	updated() {
		this.#e.ariaLabel = R(this.label, this.getAttribute("aria-label")) ?? null, this.#s(), this.#c();
	}
	render() {
		return D`<slot></slot>`;
	}
	#a() {
		return [...this.children].filter((e) => e.localName === "ocelle-segment");
	}
	#o(e) {
		let t = this.#r.tabStop(), n = /* @__PURE__ */ new Set();
		for (let { node: e, disabled: r } of this.#r.entries) n.add(e), Ta(e, "aria-pressed", e === this.#r.selected ? "true" : "false"), Ta(e, "aria-disabled", r ? "true" : null), Ta(e, "tabindex", e === t ? "0" : "-1");
		for (let e of this.#i) if (!n.has(e)) {
			for (let t of ya) e.removeAttribute(t);
			Sa(e, null);
		}
		this.#i = n, this.#s(), e !== null && !e.matches(":focus") && e.focus();
	}
	#s() {
		if (this.#n.disconnect(), this.joined && this.isConnected) {
			this.#n.observe(this);
			for (let { node: e } of this.#r.entries) this.#n.observe(e, { box: "border-box" });
		}
	}
	#c() {
		let e = this.#r.entries.map((e) => e.node), t = e.map((e) => e.offsetTop);
		e.forEach((e, n) => {
			let r = t[n];
			Sa(e, this.joined ? {
				start: t[n - 1] !== r,
				end: t[n + 1] !== r
			} : null);
		});
	}
	#l(e) {
		return this.#r.entries.find((t) => t.node === e)?.node ?? null;
	}
	#u(e) {
		let t = this.#r.entries;
		for (let n of e.composedPath()) {
			let e = t.find((e) => e.node === n);
			if (e !== void 0) return e.node;
		}
		return null;
	}
	#d(e) {
		return this.#r.entries.find((t) => t.node === e)?.disabled === !0;
	}
	#f(e) {
		let t = this.#r.select(e);
		this.#o(null), t && this.dispatchEvent(new CustomEvent("ocelle-segmented-choice-change", {
			detail: { value: this.#r.value },
			bubbles: !0,
			composed: !0
		}));
	}
	#p = (e) => {
		let t = this.#l(e.target);
		t !== null && this.#r.focusIn(t);
	};
	#m = (e) => {
		let t = this.#l(e.target);
		t !== null && this.#r.focusOut(t, e.relatedTarget) && queueMicrotask(() => {
			this.#o(this.#r.afterBlur(wa()));
		});
	};
	#h = (e) => {
		let t = this.#u(e);
		t !== null && this.#d(t) && e.preventDefault();
	};
	#g = (e) => {
		let t = this.#u(e);
		t !== null && !this.#d(t) && this.#f(t);
	};
};
function xa(e, t) {
	e.role = t;
}
function Sa(e, t) {
	let n = e[Cr];
	typeof n == "function" && n.call(e, t);
}
function Ca(e) {
	return e.map((e) => [...e.removedNodes].filter((e) => e instanceof va));
}
function wa() {
	let e = document.activeElement;
	return e === null || e === document.body;
}
function Ta(e, t, n) {
	e.getAttribute(t) !== n && (n === null ? e.removeAttribute(t) : e.setAttribute(t, n));
}
P("ocelle-segmented-choice", ba), P("ocelle-skip-link", class extends j {
	static properties = {
		target: { attribute: !1 },
		targetSelector: { attribute: "target-selector" }
	};
	static styles = o`
    :host {
      display: block;
      position: relative;
    }

    button {
      position: absolute;
      z-index: 1;
      inset-block-start: 0;
      inset-inline-start: 0;
      box-sizing: border-box;
      max-inline-size: 100%;
      min-block-size: var(--ocelle-target-min);
      padding-block: var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-3);
      border: var(--ocelle-border-width) solid currentColor;
      border-radius: var(--ocelle-radius-2);
      background: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
      font: inherit;
      overflow-wrap: anywhere;
    }

    button:not(:focus-visible) {
      inline-size: var(--ocelle-size-visually-hidden);
      block-size: var(--ocelle-size-visually-hidden);
      min-block-size: 0;
      padding: 0;
      border: 0;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
    }

    button:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      button:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
	constructor() {
		super(), this.target = null, this.targetSelector = "";
	}
	render() {
		return D`<button type="button" part="control" @click=${this.#e}><slot>Skip to main content</slot></button>`;
	}
	#e() {
		(this.target ?? this.#t())?.focus();
	}
	#t() {
		let e = this.getRootNode();
		try {
			let t = e.querySelector(this.targetSelector);
			return t instanceof HTMLElement ? t : null;
		} catch {
			return null;
		}
	}
}), P("ocelle-status-indicator", class extends j {
	static properties = {
		label: {
			type: String,
			reflect: !0
		},
		pulse: {
			type: Boolean,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "tone"];
	}
	static styles = o`
    :host {
      display: inline-block;
      vertical-align: middle;
      flex: none;
    }

    :host([hidden]) {
      display: none;
    }

    .dot {
      display: block;
      position: relative;
      inline-size: var(--ocelle-size-indicator);
      block-size: var(--ocelle-size-indicator);
      border-radius: var(--ocelle-radius-pill);
      background-color: currentColor;
    }

    .ring {
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      border: var(--ocelle-border-width) solid currentColor;
      border-radius: var(--ocelle-radius-pill);
      opacity: 0;
      animation-name: ocelle-pulse;
      animation-duration: var(--ocelle-motion-pulse);
      animation-timing-function: var(--ocelle-easing-standard);
      animation-iteration-count: 3;
    }

    @keyframes ocelle-pulse {
      from {
        inset: 0;
        opacity: 1;
      }

      to {
        inset: calc(var(--ocelle-size-indicator) * -0.5);
        opacity: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .ring {
        animation: none;
      }
    }

    @media not (forced-colors: active) {
      .status-info {
        color: var(--ocelle-color-info);
      }

      .status-success {
        color: var(--ocelle-color-success);
      }

      .status-warning {
        color: var(--ocelle-color-warning);
      }

      .status-danger {
        color: var(--ocelle-color-danger);
      }

      .status-neutral {
        color: var(--ocelle-color-neutral);
      }
    }

    @media (forced-colors: active) {
      .dot {
        forced-color-adjust: none;
        color: CanvasText;
      }
    }
  `;
	#e = this.attachInternals();
	get tone() {
		return aa(this.getAttribute("tone"));
	}
	set tone(e) {
		this.setAttribute("tone", e);
	}
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	updated() {
		jt(this.#e, R(this.label, null), !0);
	}
	render() {
		return D`<span part="dot" class="dot status-${this.tone}">${this.pulse === !0 ? D`<span part="ring" class="ring"></span>` : A}</span>`;
	}
});
// src/ocelle-tab.ts
var Ea = class extends j {
	static properties = {
		disabled: {
			type: Boolean,
			reflect: !0
		},
		value: {
			type: String,
			reflect: !0,
			noAccessor: !0,
			useDefault: !0
		}
	};
	static styles = [We, o`
      :host {
        display: flex;
        position: relative;
        flex: 0 1 auto;
        align-items: center;
        box-sizing: border-box;
        min-inline-size: 0;
        min-block-size: var(--ocelle-target-min);
        padding-block: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-3);
        color: var(--ocelle-color-ink);
        overflow-wrap: anywhere;
        cursor: default;
        outline: none;
      }

      :host([hidden]) {
        display: none;
      }

      .icon-row {
        min-inline-size: 0;
      }

      .label {
        min-inline-size: 0;
      }

      slot:not([name])::slotted(*) {
        inline-size: auto !important;
        block-size: auto !important;
        flex: initial !important;
      }

      :host([aria-selected="true"])::before {
        content: "";
        position: absolute;
        inset-inline: 0;
        inset-block-end: 0;
        border-block-end: var(--ocelle-bar-width) solid;
      }

      :host(:focus-visible)::after {
        content: "";
        position: absolute;
        inset: calc(-1 * (var(--ocelle-focus-width) + var(--ocelle-focus-offset)));
        border: var(--ocelle-focus-width) solid;
        pointer-events: none;
        z-index: 2;
      }

      @media not (forced-colors: active) {
        :host(:hover:not([aria-disabled="true"])) {
          background: var(--ocelle-color-hover-bg);
        }

        :host([aria-disabled="true"]) {
          color: var(--ocelle-color-disabled-ink);
        }

        :host([aria-selected="true"])::before {
          border-block-end-color: var(--ocelle-color-accent-strong);
        }

        :host(:focus-visible)::after {
          border-color: var(--ocelle-color-focus);
        }
      }

      @media (forced-colors: active) {
        :host([aria-selected="true"])::before {
          forced-color-adjust: none;
          border-block-end-color: Highlight;
        }

        :host(:focus-visible)::after {
          forced-color-adjust: none;
          border-color: Highlight;
        }
      }
    `];
	#e = Sr(this);
	#t = new wi();
	constructor() {
		super(), this.disabled = !1;
	}
	get value() {
		let e = [...this.parentElement?.children ?? []].filter((e) => e.localName === this.localName);
		return Ti(this.getAttribute("value"), e.indexOf(this));
	}
	set value(e) {
		this.setAttribute("value", e);
	}
	attributeChangedCallback(e, t, n) {
		e !== "value" && super.attributeChangedCallback(e, t, n);
	}
	connectedCallback() {
		super.connectedCallback(), this.#e.role = this.parentElement?.localName === "ocelle-tabs" ? "tab" : null;
	}
	render() {
		return D`<span class="icon-row"><span class="icon-slot" aria-hidden="true"><slot name="icon" @slotchange=${this.#t.slotChanged}></slot></span><span class="label"><slot></slot></span></span>`;
	}
};
P("ocelle-tab", Ea), P("ocelle-tab-panel", class extends j {
	static styles = o`
    :host {
      display: block;
      outline: none;
    }

    :host([hidden]) {
      display: none;
    }

    @media not (forced-colors: active) {
      :host(:focus-visible) {
        outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
        outline-offset: var(--ocelle-focus-offset);
      }
    }

    @media (forced-colors: active) {
      :host(:focus-visible) {
        outline: var(--ocelle-focus-width) solid Highlight;
        outline-offset: var(--ocelle-focus-offset);
      }
    }
  `;
	#e = Sr(this);
	connectedCallback() {
		super.connectedCallback(), this.#e.role = this.parentElement?.localName === "ocelle-tabs" ? "tabpanel" : null;
	}
	render() {
		return D`<slot></slot>`;
	}
});
// src/ocelle-tabs.ts
var Da = [
	"aria-selected",
	"aria-disabled",
	"aria-controls",
	"aria-labelledby",
	"tabindex"
], Oa = [
	"tabindex",
	"disabled",
	"href",
	"hidden",
	"contenteditable"
], ka = 0, Aa = class extends j {
	static shadowRootOptions = {
		...j.shadowRootOptions,
		slotAssignment: "manual"
	};
	static properties = {
		label: { type: String },
		value: {
			type: String,
			noAccessor: !0
		}
	};
	static styles = o`
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="tablist"] {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      padding: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
    }
  `;
	#e = ka += 1;
	#t = /* @__PURE__ */ new WeakMap();
	#n = new MutationObserver((e) => {
		this.#d(this.#i.delivered(ja(e), Ma()));
	});
	#r = new MutationObserver(() => {
		this.#p();
	});
	#i = new Vi("tabs", {
		read: () => this.#c().map((e, t) => ({
			node: e,
			value: Ti(e.getAttribute("value"), t),
			disabled: e.hasAttribute("disabled")
		})),
		take: () => ja(this.#n.takeRecords())
	});
	#a = /* @__PURE__ */ new Set();
	#o = null;
	constructor() {
		super(), new Ki(this, {
			axis: "inline",
			wrap: !0,
			children: () => this.#i.entries.map((e) => e.node),
			enabled: (e) => !e.hasAttribute("disabled"),
			choose: (e) => {
				this.#_(e);
			},
			moved: (e) => {
				this.#_(e);
			}
		}), this.addEventListener("focusin", this.#v, { capture: !0 }), this.addEventListener("focusout", this.#y, { capture: !0 }), this.addEventListener("mousedown", this.#b), this.addEventListener("click", this.#x);
	}
	get value() {
		return this.#i.value;
	}
	set value(e) {
		this.#d(this.#i.set(e, Ma()));
	}
	connectedCallback() {
		super.connectedCallback(), this.#n.observe(this, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: ["value", "disabled"]
		}), this.#d(this.#i.batch());
	}
	firstUpdated() {
		this.#d(null);
	}
	render() {
		return D`<div part="tablist" role="tablist" aria-label=${R(this.label, null) ?? A}><slot></slot></div><div part="panels"><slot></slot></div>`;
	}
	#s(e) {
		return [...this.children].filter((t) => t.localName === e);
	}
	#c() {
		let e = this.#s("ocelle-tab-panel").length;
		return this.#s("ocelle-tab").slice(0, e);
	}
	#l(e, t) {
		let n = this.#t.get(e);
		return e.id !== "" && e.id !== n ? e.id : (U(e, "id", t), this.#t.set(e, t), t);
	}
	#u(e) {
		for (let t of Da) e.removeAttribute(t);
		e.id === this.#t.get(e) && e.removeAttribute("id");
	}
	#d(e) {
		let t = this.#s("ocelle-tab-panel"), n = this.#i.selected, r = this.#i.tabStop(), i = /* @__PURE__ */ new Set(), a = null, o = this.#i.entries;
		t.forEach((e, t) => {
			let s = o[t];
			if (s === void 0) return;
			let { node: c, disabled: l } = s;
			i.add(c).add(e);
			let u = this.#l(c, `ocelle-tabs-${String(this.#e)}-tab-${String(t)}`), d = this.#l(e, `ocelle-tabs-${String(this.#e)}-panel-${String(t)}`);
			U(c, "aria-selected", c === n ? "true" : "false"), U(c, "aria-disabled", l ? "true" : null), U(c, "tabindex", c === r ? "0" : "-1"), U(c, "aria-controls", d), U(e, "aria-labelledby", c === n ? u : null), c === n ? a = e : U(e, "tabindex", null);
		});
		for (let e of this.#a) i.has(e) || this.#u(e);
		this.#a = i, this.#f(a), e !== null && !e.matches(":focus") && e.focus();
	}
	#f(e) {
		let [t, n] = this.renderRoot?.querySelectorAll("slot") ?? [];
		t?.assign(...this.#i.entries.map((e) => e.node)), n?.assign(...e === null ? [] : [e]), e !== this.#o && (this.#r.disconnect(), e !== null && this.#r.observe(e, {
			childList: !0,
			subtree: !0,
			attributes: !0,
			attributeFilter: Oa
		}), this.#o = e), this.#p();
	}
	#p() {
		let e = this.#o;
		e !== null && U(e, "tabindex", Pa(e) ? null : "0");
	}
	#m(e) {
		return this.#i.entries.find((t) => t.node === e)?.node ?? null;
	}
	#h(e) {
		let t = this.#i.entries;
		for (let n of e.composedPath()) {
			let e = t.find((e) => e.node === n);
			if (e !== void 0) return e.node;
		}
		return null;
	}
	#g(e) {
		return this.#i.entries.find((t) => t.node === e)?.disabled === !0;
	}
	#_(e) {
		let t = this.#i.select(e);
		this.#d(null), t && this.dispatchEvent(new CustomEvent("ocelle-tabs-change", {
			detail: { value: this.#i.value },
			bubbles: !0,
			composed: !0
		}));
	}
	#v = (e) => {
		let t = this.#m(e.target);
		t !== null && this.#i.focusIn(t);
	};
	#y = (e) => {
		let t = this.#m(e.target);
		t !== null && this.#i.focusOut(t, e.relatedTarget) && queueMicrotask(() => {
			this.#d(this.#i.afterBlur(Ma()));
		});
	};
	#b = (e) => {
		let t = this.#h(e);
		t !== null && this.#g(t) && e.preventDefault();
	};
	#x = (e) => {
		let t = this.#h(e);
		t !== null && !this.#g(t) && this.#_(t);
	};
};
function ja(e) {
	return e.map((e) => [...e.removedNodes].filter((e) => e instanceof Ea));
}
function Ma() {
	let e = document.activeElement;
	return e === null || e === document.body;
}
function Na(e) {
	if (e.matches(":disabled")) return !1;
	let t = e.hasAttribute("tabindex");
	return e.isContentEditable && !t ? !0 : e.localName === "a" && !e.hasAttribute("href") && !t ? !1 : e.tabIndex >= 0;
}
function Pa(e, t = !0) {
	for (let n of e.children) if (!n.hasAttribute("hidden") && !(!t && e instanceof Element && e.shadowRoot !== null && n.assignedSlot === null) && (n instanceof HTMLElement && Na(n) || n.shadowRoot !== null && Pa(n.shadowRoot, !1) || Pa(n, !1))) return !0;
	return !1;
}
function U(e, t, n) {
	e.getAttribute(t) !== n && (n === null ? e.removeAttribute(t) : e.setAttribute(t, n));
}
P("ocelle-tabs", Aa), P("ocelle-workflow-board", class extends j {
	static properties = { label: { type: String } };
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = [o`
      :host {
        display: block;
      }

      :host([hidden]) {
        display: none;
      }

      .region-track {
        display: flex;
        gap: var(--ocelle-space-3);
        align-items: stretch;
        min-inline-size: 100%;
      }

      ::slotted(*) {
        box-sizing: border-box;
        flex: 1 1 var(--ocelle-lane-min-width);
        min-inline-size: var(--ocelle-lane-min-width);
        contain: inline-size;
      }
    `, mr];
	#e = new yr(this, {
		box: () => this.renderRoot.querySelector(".region-box"),
		role: "region"
	});
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	render() {
		return D`<div class="region-frame"><div class="region-box" data-fade=${B(this.#e.fadeAttribute)}><div class="region-track"><slot></slot></div></div><div class="region-ring" aria-hidden="true"></div><div class="region-edge start" aria-hidden="true"></div><div class="region-edge end" aria-hidden="true"></div></div>`;
	}
	updated() {
		this.#e.setLabel(this.label);
	}
});
// src/lane-count.ts
function Fa(e) {
	let t = e?.trim() ?? "";
	if (/^[0-9]+$/.test(t)) return Ia(Number(t));
}
function Ia(e) {
	return typeof e == "number" && Number.isSafeInteger(e) && e >= 0 ? e : void 0;
}
function La(e, t, n, r) {
	let i = pr(e, void 0);
	if (i !== void 0) return i;
	let a = pr(null, t), o = n === void 0 ? void 0 : pr(null, r) ?? String(n);
	return a === void 0 ? o : o === void 0 ? a : `${a}, ${o}`;
}
P("ocelle-workflow-lane", class extends j {
	static properties = {
		label: { type: String },
		count: { converter: { fromAttribute: Fa } },
		countLabel: {
			type: String,
			attribute: "count-label"
		},
		variant: {
			type: String,
			reflect: !0
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, "aria-label"];
	}
	static styles = o`
    :host {
      display: block;
      box-sizing: border-box;
      overflow-wrap: anywhere;
    }

    :host([hidden]) {
      display: none;
    }

    .header {
      margin-block-end: var(--ocelle-space-3);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
    }

    .title,
    .count {
      unicode-bidi: isolate;
    }

    .title {
      font-weight: var(--ocelle-font-weight-strong);
    }

    .count {
      font-variant-numeric: var(--ocelle-figures);
    }

    ::slotted(*) {
      max-inline-size: 100%;
    }

    @media not (forced-colors: active) {
      :host(:not([variant="flat"])) {
        padding: var(--ocelle-space-3);
        border-radius: var(--ocelle-radius-row);
        background-color: var(--ocelle-color-sheet);
      }

      .title {
        color: var(--ocelle-color-ink);
      }

      .count {
        color: var(--ocelle-color-ink-muted);
      }

      :host([variant="flat"]) .header {
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        font-variant-numeric: var(--ocelle-figures);
        letter-spacing: var(--ocelle-tracking-eyebrow);
        text-transform: uppercase;
        color: var(--ocelle-color-ink-soft);
      }

      :host([variant="flat"]) .title,
      :host([variant="flat"]) .count {
        color: inherit;
      }
    }

    @media (forced-colors: active) {
      :host(:not([variant="flat"])) {
        padding: var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid CanvasText;
        border-radius: var(--ocelle-radius-row);
      }

      :host([variant="flat"]) .header {
        font-size: var(--ocelle-font-size-xs);
        font-weight: var(--ocelle-font-weight-strong);
        font-variant-numeric: var(--ocelle-figures);
        letter-spacing: var(--ocelle-tracking-eyebrow);
        text-transform: uppercase;
      }
    }
  `;
	attributeChangedCallback(e, t, n) {
		super.attributeChangedCallback(e, t, n), this.requestUpdate();
	}
	render() {
		let e = pr(null, this.label), t = Ia(this.count), n = La(this.getAttribute("aria-label"), this.label, t, this.countLabel), r = e === void 0 ? A : D`<span class="title">${e}</span>`, i = e !== void 0 && t !== void 0 ? " " : A, a = t === void 0 ? A : D`<span class="count">${String(t)}</span>`, o = e !== void 0 || t !== void 0 ? D`<div class="header" aria-hidden="true">${r}${i}${a}</div>` : A;
		return D`<div class="lane" role=${B(n === void 0 ? void 0 : "group")} aria-label=${B(n)}>${o}<slot></slot></div>`;
	}
});
// ../../node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directives/repeat.js
var Ra = (e, t, n) => {
	let r = /* @__PURE__ */ new Map();
	for (let i = t; i <= n; i++) r.set(e[i], i);
	return r;
}, za = mt(class extends ht {
	constructor(e) {
		if (super(e), e.type !== pt.CHILD) throw Error("repeat() can only be used in text expressions");
	}
	dt(e, t, n) {
		let r;
		n === void 0 ? n = t : t !== void 0 && (r = t);
		let i = [], a = [], o = 0;
		for (let t of e) i[o] = r ? r(t, o) : o, a[o] = n(t, o), o++;
		return {
			values: a,
			keys: i
		};
	}
	render(e, t, n) {
		return this.dt(e, t, n).values;
	}
	update(e, [t, n, r]) {
		let i = Yr(e), { values: a, keys: o } = this.dt(t, n, r);
		if (!Array.isArray(i)) return this.ut = o, a;
		let s = this.ut ??= [], c = [], l, u, d = 0, f = i.length - 1, p = 0, m = a.length - 1;
		for (; d <= f && p <= m;) if (i[d] === null) d++;
		else if (i[f] === null) f--;
		else if (s[d] === o[p]) c[p] = Kr(i[d], a[p]), d++, p++;
		else if (s[f] === o[m]) c[m] = Kr(i[f], a[m]), f--, m--;
		else if (s[d] === o[m]) c[m] = Kr(i[d], a[m]), Gr(e, c[m + 1], i[d]), d++, m--;
		else if (s[f] === o[p]) c[p] = Kr(i[f], a[p]), Gr(e, i[d], i[f]), f--, p++;
		else if (l === void 0 && (l = Ra(o, p, m), u = Ra(s, d, f)), l.has(s[d])) {
			if (l.has(s[f])) {
				let t = u.get(o[p]), n = t === void 0 ? null : i[t];
				if (n === null) {
					let t = Gr(e, i[d]);
					Kr(t, a[p]), c[p] = t;
				} else c[p] = Kr(n, a[p]), Gr(e, i[d], n), i[t] = null;
				p++;
			} else Xr(i[f]), f--;
		} else Xr(i[d]), d++;
		for (; p <= m;) {
			let t = Gr(e, c[m + 1]);
			Kr(t, a[p]), c[p++] = t;
		}
		for (; d <= f;) {
			let e = i[d++];
			e !== null && Xr(e);
		}
		return this.ut = o, Jr(e, c), k;
	}
}), Ba = [
	"aria-label",
	"aria-labelledby",
	"aria-describedby",
	"aria-current"
];
P("ocelle-workflow-node", class extends j {
	static properties = {
		nodeId: {
			type: String,
			attribute: "node-id"
		},
		label: { type: String },
		kind: { type: String },
		accountableRole: {
			type: String,
			attribute: "accountable-role"
		},
		outcomes: { attribute: !1 },
		selected: {
			type: Boolean,
			reflect: !0
		},
		waiting: {
			type: Boolean,
			reflect: !0
		},
		invalid: {
			type: Boolean,
			reflect: !0
		},
		selectionTabIndex: { attribute: !1 },
		presentation: {
			type: String,
			reflect: !0
		},
		typeLabel: {
			type: String,
			attribute: "type-label"
		},
		icon: {},
		iconTint: {
			type: String,
			attribute: "icon-tint"
		}
	};
	static get observedAttributes() {
		return [...super.observedAttributes, ...Ba];
	}
	static styles = [o`
      :host {
        display: block;
        box-sizing: border-box;
        min-inline-size: 0;
        padding: var(--ocelle-space-4);
        border: var(--ocelle-border-width) solid var(--ocelle-color-rule);
        border-radius: var(--ocelle-radius-row);
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([presentation="compact"]) {
        position: relative;
        display: grid;
        padding: 0;
        border: 0;
      }

      :host([hidden]) {
        display: none;
      }

      .face {
        display: contents;
      }

      :host([presentation="compact"]) .face {
        display: grid;
        grid-template-columns: [face-inline-start] max-content [text-column] minmax(0, 1fr) [face-inline-end];
        grid-template-rows: [face-block-start] auto [title-row] auto [states-row] auto [face-block-end];
      }

      .control {
        box-sizing: border-box;
        inline-size: 100%;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        padding: var(--ocelle-space-2) var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid;
        border-radius: var(--ocelle-radius-2);
        font: inherit;
        font-weight: var(--ocelle-font-weight-strong);
        text-align: start;
        overflow-wrap: anywhere;
        cursor: pointer;
      }

      /* The button spans the face. The sibling type and states share its tracks without becoming label text. */
      :host([presentation="compact"]) .control {
        display: grid;
        grid-area: face-block-start / face-inline-start / face-block-end / face-inline-end;
        grid-template-columns: subgrid;
        grid-template-rows: subgrid;
        align-items: start;
        padding: var(--ocelle-space-3) var(--ocelle-space-4);
        border-radius: var(--ocelle-radius-row);
      }

      :host([presentation="compact"]) .control:focus-visible {
        outline-offset: var(--ocelle-focus-offset-inset);
      }

      :host([presentation="compact"]) #title {
        grid-area: title-row / text-column / states-row / face-inline-end;
        font-size: var(--ocelle-font-size-md);
      }

      .compact-type, .compact-states {
        z-index: 1;
        margin-inline-end: calc(var(--ocelle-space-4) + var(--ocelle-border-width));
        font-weight: var(--ocelle-font-weight-strong);
        overflow-wrap: anywhere;
        pointer-events: none;
      }

      .compact-type {
        grid-area: face-block-start / text-column / title-row / face-inline-end;
        align-self: end;
        margin-block-start: calc(var(--ocelle-space-3) + var(--ocelle-border-width));
        color: var(--ocelle-color-eyebrow);
        font-size: var(--ocelle-font-size-eyebrow);
        text-transform: uppercase;
      }

      .compact-states {
        grid-area: states-row / text-column / face-block-end / face-inline-end;
        margin-block-end: calc(var(--ocelle-space-3) + var(--ocelle-border-width));
      }

      .compact-states:empty {
        display: none;
      }

      .compact-icon {
        display: grid;
        grid-area: face-block-start / face-inline-start / face-block-end / text-column;
        margin-inline-end: var(--ocelle-space-3);
        place-items: center;
        inline-size: var(--ocelle-space-8);
        block-size: var(--ocelle-space-8);
        border-radius: var(--ocelle-radius-2);
      }

      .compact-icon svg {
        inline-size: var(--ocelle-icon-size);
        block-size: var(--ocelle-icon-size);
      }

      :host(:dir(rtl)) .compact-icon .mirror {
        scale: -1 1;
      }

      .compact-state {
        display: inline-block;
        margin-block-start: var(--ocelle-space-1);
        margin-inline-end: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-2);
        border-radius: var(--ocelle-radius-2);
        font-size: var(--ocelle-font-size-xs);
      }

      /* Keep the native description target rendered so the browser can resolve its slotted content live. */
      .compact-status-source {
        position: absolute;
        inset-block-start: 0;
        inset-inline-start: 0;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        opacity: 0;
        pointer-events: none;
      }

      .details {
        margin-block-start: var(--ocelle-space-3);
        overflow-wrap: anywhere;
      }

      dl {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: var(--ocelle-space-1) var(--ocelle-space-3);
        margin: 0;
      }

      dt, .outcome-label, .state {
        font-weight: var(--ocelle-font-weight-strong);
      }

      dd {
        margin: 0;
      }

      .outcome-label, .state {
        margin-block-start: var(--ocelle-space-2);
      }

      ul {
        margin-block: 0;
        padding-inline-start: var(--ocelle-space-5);
      }

      slot[name="status"]::slotted(:not([hidden]):not(:empty)) {
        display: block;
        margin-block-start: var(--ocelle-space-2);
        overflow-wrap: anywhere;
      }

      @media not (forced-colors: active) {
        :host, .control {
          background-color: var(--ocelle-color-sheet);
          color: var(--ocelle-color-ink);
        }

        .control {
          border-color: var(--ocelle-color-control-border);
        }

        .control:hover, .control[aria-pressed="true"] {
          border-color: var(--ocelle-color-accent-strong);
        }

        .control:hover {
          background-color: var(--ocelle-color-hover-bg);
        }

        .control[aria-pressed="true"] {
          background-color: var(--ocelle-color-accent-low);
        }

        :host([presentation="compact"]) .control:hover:not([aria-pressed="true"]) {
          border-color: var(--ocelle-color-hover-border);
        }

        .compact-icon {
          color: var(--ocelle-color-neutral);
          background-color: var(--ocelle-color-neutral-bg);
        }

        .compact-icon[data-tint="accent"] {
          color: var(--ocelle-color-ink);
          background-color: var(--ocelle-color-accent-low);
        }

        .compact-icon[data-tint="info"] {
          color: var(--ocelle-color-info);
          background-color: var(--ocelle-color-info-bg);
        }

        .compact-icon[data-tint="success"] {
          color: var(--ocelle-color-success);
          background-color: var(--ocelle-color-success-bg);
        }

        .compact-icon[data-tint="warning"], .compact-waiting {
          color: var(--ocelle-color-warning);
          background-color: var(--ocelle-color-warning-bg);
        }

        .compact-invalid {
          color: var(--ocelle-color-danger);
          background-color: var(--ocelle-color-danger-bg);
        }
      }

      @media (forced-colors: active) {
        :host {
          background-color: Canvas;
          color: CanvasText;
        }

        .control {
          background-color: ButtonFace;
        }

        :host([presentation="compact"]) .control {
          forced-color-adjust: none;
        }

        :host([presentation="compact"]) .control:hover:not([aria-pressed="true"]) {
          border-color: ButtonText;
        }

        :host([presentation="compact"]) .control[aria-pressed="true"] {
          border-color: Highlight;
        }

        :host([presentation="compact"]) .control:focus-visible {
          outline-color: CanvasText;
        }

        .compact-type {
          color: ButtonText;
        }

        .compact-icon, .compact-state {
          color: CanvasText;
          background-color: Canvas;
        }
      }
    `, Ve];
	constructor() {
		super(), this.nodeId = "", this.label = "", this.kind = "", this.accountableRole = "", this.outcomes = [], this.selected = !1, this.waiting = !1, this.invalid = !1, this.selectionTabIndex = 0, this.presentation = null, this.typeLabel = null, this.icon = null, this.iconTint = null;
	}
	connectedCallback() {
		super.connectedCallback(), this.requestUpdate();
	}
	attributeChangedCallback(e, t, n) {
		Ba.includes(e) ? this.requestUpdate() : super.attributeChangedCallback(e, t, n);
	}
	focus(e) {
		this.shadowRoot?.querySelector("button")?.focus(e);
	}
	#e() {
		this.nodeId && this.dispatchEvent(new CustomEvent("ocelle-workflow-node-select", {
			bubbles: !0,
			composed: !0,
			detail: { nodeId: this.nodeId }
		}));
	}
	render() {
		let e = this.presentation === "compact", t = this.typeLabel?.trim() ?? "", n = (this.kind || "").trim(), r = e ? t || n : "", i = e ? Ht(this.icon) : void 0;
		return D`
      <div class="face">
        <button class="control" part="control" type="button" tabindex=${this.selectionTabIndex === -1 ? -1 : 0} aria-pressed=${String(this.selected)} aria-current=${this.getAttribute("aria-current") ?? A} @click=${this.#e}>
          ${i ? D`<span class="compact-icon" data-tint=${this.iconTint}>${zt(i)}</span>` : A}
          <span id="title">${this.label}</span>
        </button>
        ${r ? D`<span class="compact-type" aria-hidden="true">${r}</span>` : A}
        ${e ? D`
          <span class="compact-states" aria-hidden="true">${this.waiting ? D`<span class="compact-state compact-waiting">Waiting</span> ` : A}${this.invalid ? D`<span class="compact-state compact-invalid">Invalid</span>` : A}</span>
        ` : A}
      </div>
      <span id="name-context" hidden>${this.getAttribute("aria-label")?.trim()}</span>
      <div id="details" class="details" ?hidden=${e}>
        <dl><dt>Kind</dt><dd>${this.kind}</dd><dt>Role</dt><dd>${this.accountableRole}</dd></dl>
        ${this.outcomes.length === 0 ? A : D`
          <div class="outcome-label">Outcomes</div>
          <ul>${this.outcomes.map((e) => D`<li>${e}</li>`)}</ul>
        `}
        ${this.selected ? D`<div class="state">Selected</div>` : A}
        ${this.waiting ? D`<div class="state">Waiting</div>` : A}
        ${this.invalid ? D`<div class="state">Invalid</div>` : A}
        ${e ? A : D`<slot name="status"></slot>`}
      </div>
      ${e ? D`
        <span id="compact-description" hidden>
          Kind ${n} ${t === n ? A : t}
          Role ${this.accountableRole}
          ${this.outcomes.length > 0 ? D`Outcomes ${this.outcomes.join(" ")}` : A}
          ${this.selected ? "Selected" : A} ${this.waiting ? "Waiting" : A} ${this.invalid ? "Invalid" : A}
        </span>
        <div id="compact-status" class="compact-status-source"><slot name="status"></slot></div>
      ` : A}
    `;
	}
	updated() {
		let e = this.presentation === "compact", t = ze(this, this.getAttribute("aria-labelledby") ?? void 0);
		t.length === 0 && t.push(...this.renderRoot.querySelectorAll("#name-context:not(:empty)"));
		for (let n of this.renderRoot.querySelectorAll("button")) n.ariaLabelledByElements = [...this.renderRoot.querySelectorAll("#title"), ...t], n.ariaDescribedByElements = [...this.renderRoot.querySelectorAll(e ? "#compact-description, #compact-status" : "#details"), ...ze(this, this.getAttribute("aria-describedby") ?? void 0)];
	}
});
// src/workflow-canvas-edit.ts
function Va(e, t, n) {
	if (!e.nodes.find(({ id: e }) => e === t)?.outcomes.some(({ id: e }) => e === n)) return null;
	let r = e.connections.find((e) => e.sourceId === t && e.outcomeId === n)?.destinationId ?? null;
	return r !== null && !e.nodes.some(({ id: e }) => e === r) ? null : {
		sourceId: t,
		outcomeId: n,
		currentDestinationId: r,
		destinationId: null
	};
}
function Ha(e, t) {
	return Va(e, t.sourceId, t.outcomeId)?.currentDestinationId === t.currentDestinationId && (t.destinationId === null || e.nodes.some(({ id: e }) => e === t.destinationId));
}
function Ua(e, t) {
	let { sourceId: n, outcomeId: r, currentDestinationId: i } = e, a = t ? i : e.destinationId;
	return a === null || !t && a === i ? null : {
		operation: t ? "disconnect" : i === null ? "connect" : "reassign",
		sourceId: n,
		outcomeId: r,
		destinationId: a
	};
}
// src/workflow-canvas-graph.ts
function Wa(e, t) {
	let n = new Map(e.nodes.map((e) => [e.id, e])), r = /* @__PURE__ */ new Map();
	for (let { nodeId: e, x: i, y: a } of t) n.has(e) && Number.isFinite(i) && Number.isFinite(a) && r.set(e, {
		x: i,
		y: a
	});
	let i = [];
	for (let { sourceId: t, outcomeId: r, destinationId: a } of e.connections) {
		let e = n.get(t), o = n.get(a);
		if (e === void 0 || o === void 0) continue;
		let s = e.outcomes.find(({ id: e }) => e === r);
		s !== void 0 && i.push({
			source: e,
			outcome: s,
			destination: o
		});
	}
	let a = i.filter(({ source: e, destination: t }) => r.has(e.id) && r.has(t.id));
	return {
		nodes: e.nodes,
		positions: r,
		relationships: i,
		drawableConnections: a
	};
}
// src/workflow-canvas-navigation.ts
function Ga(e, t, n) {
	return n !== null && t.has(n) ? n : e.find((e) => t.has(e)) ?? null;
}
function Ka(e, t, n, r) {
	let i = e.filter((e) => t.has(e)), a = i.indexOf(n);
	if (a === -1) return null;
	switch (r) {
		case "Home": return i[0] ?? null;
		case "End": return i.at(-1) ?? null;
		case "ArrowLeft":
		case "ArrowUp": return i[a - 1] ?? null;
		case "ArrowRight":
		case "ArrowDown": return i[a + 1] ?? null;
	}
}
function qa(e, t, n) {
	if (t.has(n)) return n;
	let r = e.indexOf(n);
	if (r === -1) return null;
	let i = (e) => t.has(e);
	return e.slice(r + 1).find(i) ?? e.findLast(i) ?? null;
}
function Ja(e, t, n, r) {
	return e?.generation !== n || e.focusEpoch !== r || !t.has(e.nodeId) ? null : e.nodeId;
}
// src/workflow-canvas-clip-geometry.ts
var W = 1e-7, Ya = 16, Xa = 12e3;
function Za(e, t, n) {
	return {
		x: e.x + (t.x - e.x) * n,
		y: e.y + (t.y - e.y) * n
	};
}
function G(e, t) {
	return {
		x: e.x - t.x,
		y: e.y - t.y
	};
}
function Qa(e, t) {
	return e.x * t.y - e.y * t.x;
}
function K(e) {
	return e.kind === "arc" ? e.first : e.points[0];
}
function q(e) {
	return e.kind === "arc" ? e.last : e.points.at(-1) ?? e.points[1];
}
function $a(e, t) {
	return {
		x: e.center.x + e.u.x * Math.cos(t) + e.v.x * Math.sin(t),
		y: e.center.y + e.u.y * Math.cos(t) + e.v.y * Math.sin(t)
	};
}
function eo(e, t) {
	if (e.kind === "arc") {
		let n = e.sweep * t, r = e.angle + n, i = $a(e, r);
		return [{
			...e,
			sweep: n,
			last: i
		}, {
			...e,
			angle: r,
			sweep: e.sweep - n,
			first: i
		}];
	}
	let n = [e.points[0]], r = [q(e)], i = e.points;
	return e.points.slice(1).forEach(() => {
		i = i.slice(0, -1).map((e, n) => Za(e, i[n + 1] ?? e, t)), n.push(i[0]), r.unshift(i.at(-1) ?? i[0]);
	}), [{
		kind: "bezier",
		points: n
	}, {
		kind: "bezier",
		points: r
	}];
}
function to(e) {
	return [...new Set(e)].filter((e) => e > 0 && e < 1).sort((e, t) => e - t);
}
function no(e, t) {
	if (e.kind === "arc") {
		let n = Math.atan2(e.v[t], e.u[t]), r = Math.floor((e.angle - n) / Math.PI);
		return to([
			-1,
			0,
			1,
			2
		].map((t) => (n + (r + t) * Math.PI - e.angle) / e.sweep));
	}
	let [n, r, i, a] = e.points;
	if (i === void 0) return [];
	let o = r[t] - n[t], s = i[t] - r[t];
	if (a === void 0) return to([-o / (s - o)]);
	let c = a[t] - i[t], l = 2 * (s - o), u = o - 2 * s + c, d = Math.sqrt(l * l - 4 * u * o), f = -(l + (Math.sign(l) || 1) * d) / 2;
	return to([f / u, o / f]);
}
function ro(e) {
	let t = Infinity, n = Infinity, r = -Infinity, i = -Infinity;
	for (let a of e) t = Math.min(t, a.x), r = Math.max(r, a.x), n = Math.min(n, a.y), i = Math.max(i, a.y);
	return {
		left: t,
		top: n,
		right: r,
		bottom: i
	};
}
function io(e) {
	if (e.kind === "bezier") return ro(e.points);
	let t = [...no(e, "x"), ...no(e, "y")];
	return ro([
		e.first,
		e.last,
		...t.map((t) => $a(e, e.angle + t * e.sweep))
	]);
}
function ao(e, t) {
	return e.right + W < t.left || t.right + W < e.left || e.bottom + W < t.top || t.bottom + W < e.top;
}
function oo(e) {
	return e.kind === "bezier" && e.points.length === 2;
}
function so(e, t, n) {
	let r = 0, i = 1, a = [[
		e.x,
		t.x - e.x,
		n.left - W,
		n.right + W
	], [
		e.y,
		t.y - e.y,
		n.top - W,
		n.bottom + W
	]];
	for (let [e, t, n, o] of a) {
		if (t === 0) continue;
		let a = (n - e) / t, s = (o - e) / t;
		r = Math.max(r, Math.min(a, s)), i = Math.min(i, Math.max(a, s));
	}
	return r <= i;
}
function co(e, t, n) {
	let r = Number(e.y <= n.y) - Number(t.y <= n.y), i = Qa(G(t, e), G(n, e));
	return Math.sign(i) === r ? r : 0;
}
function lo(e) {
	return {
		segment: e,
		bounds: io(e)
	};
}
function uo(e, t, n) {
	let r = {
		x: t.left,
		y: t.top
	}, i = 0, a = ({ segment: e, bounds: o }, s) => {
		if (--n.left < 0) return !1;
		if (!ao(o, t)) {
			if (!oo(e)) return s !== Ya && eo(e, .5).every((e) => a(lo(e), s + 1));
			if (so(K(e), q(e), t)) return !1;
		}
		return i += co(K(e), q(e), r), !0;
	};
	return e.every((e) => a(e, 0)) ? i : void 0;
}
function fo(e) {
	let t = [.../* @__PURE__ */ new Set([...no(e, "x"), ...no(e, "y")])].sort((e, t) => e - t), n = [], r = e, i = 0;
	for (let e of t) {
		let [t, a] = eo(r, (e - i) / (1 - i));
		n.push(t), r = a, i = e;
	}
	return [...n, r];
}
function po(e, t, n, r) {
	let i = G(t, e), a = Qa(i, G(n, e)), o = Qa(i, G(r, e));
	return Math.sign(a) === Math.sign(o) && Math.min(Math.abs(a), Math.abs(o)) > W * Math.hypot(i.x, i.y);
}
function mo(e, t, n) {
	let r = G(K(e), n), i = G(q(t), n);
	return ["x", "y"].some((e) => Math.sign(r[e]) * Math.sign(i[e]) <= 0 && Math.max(Math.abs(r[e]), Math.abs(i[e])) > W);
}
function ho(e, t, n, r, i = 0) {
	if (--n.left < 0) return !1;
	let a = ro([K(e), q(e)]), o = ro([K(t), q(t)]);
	if (ao(a, o) || r !== void 0 && mo(e, t, r)) return !0;
	if (oo(e) && oo(t)) {
		if (r !== void 0) {
			let n = G(K(e), r), i = G(q(t), r);
			return Math.abs(Qa(n, i)) > W * Math.hypot(n.x, n.y, i.x, i.y);
		}
		return po(K(e), q(e), K(t), q(t)) || po(K(t), q(t), K(e), q(e));
	}
	if (i === Ya) return !1;
	if (Math.max(a.right - a.left, a.bottom - a.top) > Math.max(o.right - o.left, o.bottom - o.top)) {
		let [a, o] = eo(e, .5);
		return ho(a, t, n, void 0, i + 1) && ho(o, t, n, r, i + 1);
	}
	let [s, c] = eo(t, .5);
	return ho(e, s, n, r, i + 1) && ho(e, c, n, void 0, i + 1);
}
function go(e, t) {
	let n = e.flatMap((e, t) => {
		let n = e.flatMap(fo);
		return n.map((e, r) => ({
			segment: e,
			id: t,
			index: r,
			length: n.length
		}));
	});
	for (let [e, r] of n.entries()) for (let i of n.slice(e + 1)) {
		if (r.id === i.id) {
			if (i.index === r.index + 1) {
				if (!ho(r.segment, i.segment, t, q(r.segment))) return !1;
				continue;
			}
			if (r.index === 0 && i.index === i.length - 1) {
				if (!ho(i.segment, r.segment, t, q(i.segment))) return !1;
				continue;
			}
		}
		if (!ho(r.segment, i.segment, t)) return !1;
	}
	return !0;
}
function _o(e, t) {
	if (e.kind === "arc") return Qa(G(e.center, t), G(e.last, e.first)) + Qa(e.u, e.v) * e.sweep;
	let [n, r, i, a] = e.points, o = G(r, n), s = [G(n, t), o];
	if (i !== void 0) {
		let e = G(i, r), t = G(e, o), n = a === void 0 ? 2 : 3;
		s[1] = {
			x: n * o.x,
			y: n * o.y
		}, s.push({
			x: (n === 2 ? 1 : 3) * t.x,
			y: (n === 2 ? 1 : 3) * t.y
		}), a !== void 0 && s.push(G(G(G(a, i), e), t));
	}
	let c = 0;
	for (let [e, t] of s.entries()) for (let [n, r] of s.entries()) e + n > 0 && (c += Qa(t, r) * n / (e + n));
	return c;
}
function vo(e, t) {
	let n = { left: Xa };
	if (!go(e, n)) return;
	let r = [];
	for (let i of e) {
		let a = K(i[0]), o = i.reduce((e, t) => e + _o(t, a), 0), s = i.reduce((e, t) => {
			let n = io(t);
			return Math.max(e, Math.abs(n.left - a.x), Math.abs(n.right - a.x), Math.abs(n.top - a.y), Math.abs(n.bottom - a.y));
		}, 0), c = 2 ** -52 * s * s * 128 * i.length;
		if (!Number.isFinite(o) || Math.abs(o) <= Math.max(W, c)) return;
		if (t === "evenodd") {
			r.push(i);
			continue;
		}
		let l = 0;
		for (let t of e) {
			if (t === i) continue;
			let e = {
				left: a.x,
				top: a.y,
				right: a.x,
				bottom: a.y
			}, r = uo(t.map(lo), e, n);
			if (r === void 0) return;
			l += r;
		}
		l + Math.sign(o) === 0 != (l === 0) && r.push(i);
	}
	return r;
}
// src/workflow-canvas-custom-clip.ts
var yo = "http://www.w3.org/2000/svg", bo = 1e7, xo = 12e3, So = 128, Co = () => !1, wo = {
	kind: "unapplied",
	inputs: [],
	references: [],
	contains: Co
}, To = {
	kind: "unverified",
	inputs: [],
	references: [],
	contains: Co
};
function Eo(e, t) {
	return e.x === t.x && e.y === t.y;
}
function Do(e, t) {
	return {
		kind: "bezier",
		points: [e, t]
	};
}
function Oo(e, t, n, r, i, a, o) {
	if (Eo(e, t)) return;
	let s = Math.abs(n), c = Math.abs(r);
	if (s === 0 || c === 0) return Do(e, t);
	let l = i * Math.PI / 180, u = Math.cos(l), d = Math.sin(l), f = (e.x - t.x) / 2, p = (e.y - t.y) / 2, m = u * f + d * p, h = -d * f + u * p, g = Math.max(1, Math.hypot(m / s, h / c));
	s *= g, c *= g;
	let _ = m / s, v = h / c, y = _ * _ + v * v, b = (a === o ? -1 : 1) * Math.sqrt(Math.max(0, (1 - y) / y)), x = b * s * v, S = -b * c * _, C = {
		x: (e.x + t.x) / 2 + u * x - d * S,
		y: (e.y + t.y) / 2 + d * x + u * S
	}, w = Math.atan2((h - S) / c, (m - x) / s), ee = Math.atan2((-h - S) / c, (-m - x) / s), T = o ? 1 : -1, te = ee - w;
	return Math.sign(te) === -T && (te += T * 2 * Math.PI), {
		kind: "arc",
		first: e,
		last: t,
		center: C,
		angle: w,
		sweep: te,
		u: {
			x: s * u,
			y: s * d
		},
		v: {
			x: -c * d,
			y: c * u
		}
	};
}
function ko(e) {
	let t = [], n, r = 0, i, a, o = !1, s = {
		x: 0,
		y: 0
	}, c, l, u, d = 0, f = /[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y, p = /[01]/y, m = /[\t\r\n ,]*/y, h = () => {
		m.lastIndex = r, r += m.exec(e)?.[0].length ?? 0;
	}, g = (t = f) => {
		h(), t.lastIndex = r;
		let n = t.exec(e);
		if (n === null) throw SyntaxError();
		r = t.lastIndex;
		let i = Number(n[0]);
		if (!(Math.abs(i) < bo)) throw RangeError();
		return i;
	}, _ = (e) => {
		if (d++, d > So) throw RangeError();
		e.kind === "bezier" && e.points.every((t) => Eo(t, e.points[0])) || (n === void 0 ? n = [e] : n.push(e));
	}, v = () => {
		c !== void 0 && (Eo(s, c) || _(Do(s, c)), n !== void 0 && t.push(n), n = void 0, s = c, c = void 0);
	};
	try {
		for (;;) {
			h();
			let t = e.charAt(r);
			if (!t) break;
			if (/[a-z]/i.test(t) && (i = t.toUpperCase(), a = i !== t, r++), !o && i !== "M") return;
			let n = (e, t) => a ? {
				x: e + s.x,
				y: t + s.y
			} : {
				x: e,
				y: t
			}, d = () => n(g(), g()), f = (e) => e === void 0 ? s : {
				x: 2 * s.x - e.x,
				y: 2 * s.y - e.y
			}, m = (e, t, n) => {
				c ??= s, _({
					kind: "bezier",
					points: t === void 0 ? [s, e] : n === void 0 ? [
						s,
						t,
						e
					] : [
						s,
						t,
						n,
						e
					]
				}), s = e;
			}, y = l, b = u;
			switch (l = void 0, u = void 0, i) {
				case "M": {
					let e = d();
					v(), c = s = e, o = !0, i = "L";
					break;
				}
				case "Z":
					v(), i = void 0;
					break;
				case "L":
					m(d());
					break;
				case "H": {
					let e = g();
					m({
						x: a ? s.x + e : e,
						y: s.y
					});
					break;
				}
				case "V": {
					let e = g();
					m({
						x: s.x,
						y: a ? s.y + e : e
					});
					break;
				}
				case "C": {
					let e = d();
					l = d(), m(d(), e, l);
					break;
				}
				case "S":
					l = d(), m(d(), f(y), l);
					break;
				case "Q":
					u = d(), m(d(), u);
					break;
				case "T":
					u = f(b), m(d(), u);
					break;
				case "A": {
					let e = g(), t = g(), n = g(), r = g(p) === 1, i = g(p) === 1, a = d(), o = Oo(s, a, e, t, n, r, i);
					c ??= s, o !== void 0 && _(o), s = a;
					break;
				}
				default: return;
			}
		}
		v();
	} catch {
		return;
	}
	return t;
}
var Ao = new class {
	#e = /* @__PURE__ */ new Map();
	read(e, t) {
		if (e.length > xo) return;
		let n = `${t}:${e}`;
		if (this.#e.has(n)) return this.#e.get(n);
		if (this.#e.size === 32) {
			let e = this.#e.keys().next();
			this.#e.delete(e.value);
		}
		let r = ko(e), i = r?.every((e) => e.every((e) => No(io(e)))) === !0 ? vo(r, t) : void 0;
		return this.#e.set(n, i), i;
	}
}();
function jo(e, t) {
	let n = ({ x: e, y: n }) => ({
		x: t.a * e + t.c * n + t.e,
		y: t.b * e + t.d * n + t.f
	}), r = ({ x: e, y: n }) => ({
		x: t.a * e + t.c * n,
		y: t.b * e + t.d * n
	});
	return e.kind === "arc" ? {
		...e,
		first: n(e.first),
		last: n(e.last),
		center: n(e.center),
		u: r(e.u),
		v: r(e.v)
	} : {
		kind: "bezier",
		points: e.points.map(n)
	};
}
function Mo(e, t, n, r, i) {
	let a = Ao.read(e, t), o = {
		...To,
		inputs: r,
		references: i
	};
	if (a === void 0 || !Po(n)) return o;
	let s = a.map((e) => e.map((e) => {
		let t = jo(e, n);
		return {
			segment: t,
			bounds: io(t)
		};
	}));
	return s.some((e) => e.some(({ bounds: e }) => !No(e))) ? o : {
		kind: "shape",
		inputs: r,
		references: i,
		contains(e) {
			if (!No(e)) return !1;
			let t = { left: Xa }, n = !1;
			for (let r of s) {
				let i = uo(r, e, t);
				if (i === void 0) return !1;
				n = n !== (i !== 0);
			}
			return n;
		}
	};
}
function No(e) {
	return [
		e.left,
		e.right,
		e.top,
		e.bottom
	].every((e) => Math.abs(e) < bo);
}
function Po(e) {
	let t = e.a * e.d - e.b * e.c;
	return e.is2D && Number.isFinite(t) && t !== 0 && Number.isFinite(e.e) && Number.isFinite(e.f);
}
function Fo(e, t) {
	let n = /^url\((?:"(#[^"\\]+)"|'(#[^'\\]+)'|(#[^\s"'()\\]+))\)$/.exec(t), r = n?.[1] ?? n?.[2] ?? n?.[3];
	if (!e.isConnected || r === void 0) return;
	let i = e.getRootNode();
	if (i === e.ownerDocument || i instanceof ShadowRoot) try {
		return {
			root: i,
			id: decodeURIComponent(r.slice(1))
		};
	} catch {}
}
function Io({ root: e, id: t }) {
	let n = e.querySelectorAll(`#${CSS.escape(t)}`);
	if (!(n.length > 1)) return n.item(0);
}
function Lo(e) {
	let t = [], n = e;
	for (; n !== null;) {
		t.push(n);
		let e = n.getRootNode();
		n = n.assignedSlot ?? n.parentElement ?? (e instanceof ShadowRoot ? e.host : null);
	}
	return t;
}
function Ro(e, t = !1) {
	let { filter: n } = e, r = n !== "none" && (!t || n !== "grayscale(1)" && n !== "opacity(1)");
	return e.maskImage !== "none" || r || e.opacity === "0" || e.contentVisibility === "hidden";
}
function zo(e) {
	return [
		e.rotate,
		e.scale,
		e.translate,
		e.perspective,
		e.offsetPath
	].some((e) => e !== "none") || e.zoom !== "1";
}
function Bo(e) {
	if (zo(e)) return;
	if (e.transform === "none") return new DOMMatrixReadOnly();
	if (e.transformBox !== "view-box" || e.transformOrigin !== "0px 0px") return;
	let t = new DOMMatrixReadOnly(e.transform);
	return Po(t) ? t : void 0;
}
function Vo(e) {
	return e.display !== "none" && e.visibility === "visible" && e.opacity === "1" && !Ro(e);
}
function Ho(e, t, n) {
	if (t.clipPath === "none") return !0;
	let r = Fo(e, t.clipPath);
	return r !== void 0 && (n.push(r), Io(r) === null);
}
function J(e) {
	return /^-?(?:\d+(?:\.\d*)?|\.\d+)px$/.test(e) ? Number.parseFloat(e) : void 0;
}
function Uo(e, t, n, r) {
	return n > 0 && r > 0 ? [
		"M",
		e - n,
		t,
		"A",
		n,
		r,
		0,
		1,
		1,
		e + n,
		t,
		"A",
		n,
		r,
		0,
		1,
		1,
		e - n,
		t,
		"Z"
	].join(" ") : "";
}
function Wo(e) {
	let t = J(e("x")), n = J(e("y")), r = J(e("width")), i = J(e("height"));
	if (t === void 0 || n === void 0 || r === void 0 || i === void 0) return;
	if (!(r > 0 && i > 0)) return "";
	let a = e("rx"), o = e("ry"), s = J(a), c = J(o);
	if (a !== "auto" && s === void 0 || o !== "auto" && c === void 0) return;
	let l = t + r, u = n + i, d = Math.min(r / 2, s ?? c ?? 0), f = Math.min(i / 2, c ?? s ?? 0);
	return d > 0 && f > 0 ? [
		"M",
		t + d,
		n,
		"H",
		l - d,
		"A",
		d,
		f,
		0,
		0,
		1,
		l,
		n + f,
		"V",
		u - f,
		"A",
		d,
		f,
		0,
		0,
		1,
		l - d,
		u,
		"H",
		t + d,
		"A",
		d,
		f,
		0,
		0,
		1,
		t,
		u - f,
		"V",
		n + f,
		"A",
		d,
		f,
		0,
		0,
		1,
		t + d,
		n,
		"Z"
	].join(" ") : [
		"M",
		t,
		n,
		"H",
		l,
		"V",
		u,
		"H",
		t,
		"Z"
	].join(" ");
}
function Go(e, t) {
	if (e.namespaceURI === yo) switch (e.localName) {
		case "path": {
			let e = t("d");
			return e === "none" ? "" : /^path\("([^"\\]*)"\)$/.exec(e)?.[1];
		}
		case "rect": return Wo(t);
		case "circle":
		case "ellipse": {
			let n = J(t("cx")), r = J(t("cy")), i = e.localName === "circle", a = J(t(i ? "r" : "rx")), o = i ? a : J(t("ry"));
			return n === void 0 || r === void 0 || a === void 0 || o === void 0 ? void 0 : Uo(n, r, a, o);
		}
		case "polygon":
		case "polyline": {
			if (!(e instanceof SVGPolygonElement || e instanceof SVGPolylineElement)) return;
			let { animatedPoints: t } = e;
			if (t.numberOfItems > So) return;
			let n = Array.from({ length: t.numberOfItems }, (e, n) => {
				let { x: r, y: i } = t.getItem(n);
				return [r, i].join(" ");
			});
			return n.length === 0 ? "" : `M ${n.join(" L ")} Z`;
		}
	}
}
function Ko(e, t) {
	let n = t("clip-rule");
	if (n !== "nonzero" && n !== "evenodd") return;
	let r = Go(e, t);
	return r === void 0 ? void 0 : {
		data: r,
		rule: n
	};
}
function qo(e, t, n, r) {
	let i = Fo(e, t);
	if (i === void 0) return To;
	let a = Io(i), o = [i];
	if (a === void 0) return {
		...To,
		references: o
	};
	if (!(a instanceof SVGClipPathElement)) return {
		...wo,
		references: o
	};
	let s = Lo(a), c = {
		...To,
		inputs: s,
		references: o
	}, l = a.firstElementChild;
	if (l === null || (s.unshift(l), a.childElementCount !== 1 || r === void 0 || !(e instanceof HTMLElement))) return c;
	let u = a.ownerDocument.defaultView;
	if (u === null) return c;
	let d = u.getComputedStyle(a), f = u.getComputedStyle(l), p = Ho(a, d, o), m = Ho(l, f, o), h = s.slice(2).every((e) => {
		if (e.namespaceURI !== yo) return !0;
		let t = u.getComputedStyle(e);
		return Vo(t) && t.clipPath === "none" && t.transform === "none" && !zo(t);
	});
	if (!p || !m || !h || !Vo(d) || !Vo(f)) return c;
	let g = a.getAttribute("clipPathUnits");
	if (g !== null && g !== "userSpaceOnUse" && g !== "objectBoundingBox" || a.clipPathUnits.baseVal !== a.clipPathUnits.animVal) return c;
	let _ = Ko(l, (e) => f.getPropertyValue(e)), v = Bo(d), y = Bo(f);
	if (_ === void 0 || v === void 0 || y === void 0) return c;
	let b = g === "objectBoundingBox" ? n.right - n.left : r.x, x = g === "objectBoundingBox" ? n.bottom - n.top : r.y, S = new DOMMatrixReadOnly([
		b,
		0,
		0,
		x,
		n.left,
		n.top
	]);
	return Mo(_.data, _.rule, S.multiply(v).multiply(y), s, o);
}
function Jo(e, t, n, r, i) {
	if (t.startsWith("url(")) return qo(e, t, n, r);
	if (r === void 0 || !(e instanceof HTMLElement)) return To;
	let a = /^(?:(border-box|padding-box|content-box|margin-box|fill-box|stroke-box|view-box) )?path\((?:(evenodd|nonzero), )?"([^"\\]*)"\)(?: (border-box|padding-box|content-box|margin-box|fill-box|stroke-box|view-box))?$/.exec(t);
	if (a === null || a[1] !== void 0 && a[4] !== void 0) return To;
	let [, o, s, c, l] = a, u = i(o ?? l);
	if (c === void 0 || u === void 0) return To;
	let d = new DOMMatrixReadOnly([
		r.x,
		0,
		0,
		r.y,
		u.left,
		u.top
	]);
	return Mo(c, s === "evenodd" ? "evenodd" : "nonzero", d, [], []);
}
// src/workflow-canvas-viewport.ts
var Yo = /* @__PURE__ */ new Set([
	"auto",
	"clip",
	"hidden",
	"scroll"
]);
function Xo(e, t, n) {
	if (e.startsWith("calc(")) {
		let [r, i, a] = e.slice(5, -1).split(" "), o = parseFloat(a) * n;
		return parseFloat(r) / 100 * t + (i === "-" ? -o : o);
	}
	let r = parseFloat(e);
	return e.endsWith("%") ? r / 100 * t : r * n;
}
function Zo(e, t, n, r, i) {
	let a = t - e, o = Xo(n, a, i), s = Xo(r, a, i), c = o + s;
	if (c > a) {
		let t = e + o / c * a;
		return [t, t];
	}
	return [e + o, t - s];
}
function Qo(e, t, n, r, i) {
	if (n === void 0) return e;
	if (n === "margin-box") return {
		left: e.left - parseFloat(t.marginLeft) * r,
		right: e.right + parseFloat(t.marginRight) * r,
		top: e.top - parseFloat(t.marginTop) * i,
		bottom: e.bottom + parseFloat(t.marginBottom) * i
	};
	let a = n === "content-box";
	return {
		left: e.left + r * (parseFloat(t.borderLeftWidth) + (a ? parseFloat(t.paddingLeft) : 0)),
		right: e.right - r * (parseFloat(t.borderRightWidth) + (a ? parseFloat(t.paddingRight) : 0)),
		top: e.top + i * (parseFloat(t.borderTopWidth) + (a ? parseFloat(t.paddingTop) : 0)),
		bottom: e.bottom - i * (parseFloat(t.borderBottomWidth) + (a ? parseFloat(t.paddingBottom) : 0))
	};
}
function* $o(e) {
	let t = e;
	for (;;) {
		let e = t.getRootNode(), n = t.assignedSlot ?? t.parentElement ?? (e instanceof ShadowRoot ? e.host : null);
		if (n === null) return;
		yield n, t = n;
	}
}
function es(e) {
	if (e.getClientRects().length !== 1) return;
	let t = 1, n = 1;
	for (let r of [e, ...$o(e)]) {
		let e = getComputedStyle(r), i = [
			e.rotate,
			e.scale,
			e.perspective,
			e.offsetPath
		];
		if (!(r instanceof HTMLElement) || i.some((e) => e !== "none") || e.zoom !== "1") return;
		let a = new DOMMatrixReadOnly(e.transform);
		if (!a.is2D || a.b !== 0 || a.c !== 0 || a.a <= 0 || a.d <= 0) return;
		t *= a.a, n *= a.d;
	}
	return Number.isFinite(t) && Number.isFinite(n) && t > 0 && n > 0 ? {
		x: t,
		y: n
	} : void 0;
}
function ts(e) {
	let t = /polygon\((?:evenodd, )?((?:-?[\d.]+(?:px|%) -?[\d.]+(?:px|%)(?:, )?)+)\)/.exec(e);
	return t?.[0] === e ? t[1] : void 0;
}
function ns(e, t, n) {
	return e.split(", ").map((e) => {
		let [r, i] = e.split(" ");
		return {
			x: t.left + Xo(r, t.width, n.x),
			y: t.top + Xo(i, t.height, n.y)
		};
	});
}
function rs(e, t, n, r) {
	let i = /(?:ellipse|circle)\(([\d.]+(?:px|%))(?: ([\d.]+(?:px|%)))?(?: at (-?[\d.]+(?:px|%)) (-?[\d.]+(?:px|%)))?\)/.exec(e);
	if (i?.[0] !== e) return;
	let [a, o = a, s = "50%", c = "50%"] = i.slice(1), l = t.left + Xo(s, t.width, n.x), u = t.top + Xo(c, t.height, n.y), d = r ? Math.hypot(t.width / n.x, t.height / n.y) / Math.SQRT2 : null;
	return {
		x: l,
		y: u,
		radiusX: Xo(a, d === null ? t.width : d * n.x, n.x),
		radiusY: Xo(o, d === null ? t.height : d * n.y, n.y)
	};
}
function is(e) {
	let t = e.indexOf(" round "), n = t === -1 ? e : e.slice(0, t) + e.slice(e.lastIndexOf(")")), r = /inset\(((?:[\d.%px -]|calc\(-?[\d.]+% [+-] [\d.]+px\))+)\)(?: (padding-box|content-box|margin-box))?/.exec(n);
	return r?.[0] === n ? r : null;
}
function as(e) {
	let { x: t, y: n } = e[0], r = t, i = n;
	for (let { x: a, y: o } of e) t = Math.min(t, a), n = Math.min(n, o), r = Math.max(r, a), i = Math.max(i, o);
	return {
		left: t,
		top: n,
		right: r,
		bottom: i
	};
}
function os(e, t, n, r) {
	let i = t - e, a = (n - e) / i, o = (r - e) / i;
	return [Math.min(a, o), Math.max(a, o)];
}
function ss(e, t) {
	return e.some((n, r) => {
		let i = e[r + 1] ?? e[0], [a, o] = os(n.x, i.x, t.left, t.right), [s, c] = os(n.y, i.y, t.top, t.bottom);
		return Math.max(0, a, s) < Math.min(1, o, c);
	});
}
function cs(e, { includeSurfaceBounds: t = !0 } = {}) {
	let n = t ? e.getBoundingClientRect() : void 0, r = e.ownerDocument.documentElement, i = Math.max(0, n?.left ?? 0), a = Math.max(0, n?.top ?? 0), o = Math.min(r.clientWidth, n?.right ?? r.clientWidth), s = Math.min(r.clientHeight, n?.bottom ?? r.clientHeight), c = !1, l = [], u = [], d = [];
	for (let t of [e, ...$o(e)]) {
		let n = getComputedStyle(t);
		if (n.display === "contents") continue;
		Ro(n, t !== e && t instanceof HTMLElement) && d.push(To);
		let r = n.contain, f = n.display === "inline", p = !f && (r === "content" || r === "strict" || r.split(" ").includes("paint")), m = !f || t instanceof SVGElement, h = t !== e && (p || m && Yo.has(n.overflowX)), g = t !== e && (p || m && Yo.has(n.overflowY)), _ = n.clipPath, v = _.slice(0, _.indexOf("(")), y = v === "ellipse" || v === "circle";
		c ||= v === "inset" || y;
		let b = null, x;
		switch (v) {
			case "inset":
				b = is(_);
				break;
			case "polygon": x = ts(_);
		}
		let S = b?.[1], C = x !== void 0 || y ? es(t) : void 0;
		if (_ !== "none" && !y && v !== "inset" && C === void 0) {
			let e = t.getBoundingClientRect(), r = es(t);
			d.push(Jo(t, _, e, r, (t) => {
				if (r === void 0) return;
				let i = t === "fill-box" ? "content-box" : t;
				return i === "padding-box" || i === "content-box" || i === "margin-box" ? Qo(e, n, i, r.x, r.y) : e;
			}));
		}
		if (!h && !g && S === void 0 && C === void 0) continue;
		let w = t.getBoundingClientRect(), ee = t instanceof HTMLElement && t.offsetWidth > 0 ? w.width / t.offsetWidth : 1, T = t instanceof HTMLElement && t.offsetHeight > 0 ? w.height / t.offsetHeight : 1;
		if (h) {
			let e = w.left + t.clientLeft * ee;
			i = Math.max(i, e), o = Math.min(o, e + t.clientWidth * ee);
		}
		if (g) {
			let e = w.top + t.clientTop * T;
			a = Math.max(a, e), s = Math.min(s, e + t.clientHeight * T);
		}
		if (C !== void 0) {
			let e;
			if (x !== void 0) {
				let t = ns(x, w, C);
				l.push(t), e = as(t);
			} else {
				let t = rs(_, w, C, v === "circle");
				if (t !== void 0) {
					u.push(t);
					let { x: n, y: r, radiusX: i, radiusY: a } = t;
					e = {
						left: n - i,
						right: n + i,
						top: r - a,
						bottom: r + a
					};
				}
			}
			e !== void 0 && (i = Math.max(i, e.left), o = Math.min(o, e.right), a = Math.max(a, e.top), s = Math.min(s, e.bottom));
		}
		if (S !== void 0) {
			let [e, t = e, r = e, c = t] = S.match(/calc\([^)]+\)|[^ ]+/g), l = Qo(w, n, b?.[2], ee, T), [u, d] = Zo(l.left, l.right, c, t, ee), [f, p] = Zo(l.top, l.bottom, e, r, T);
			i = Math.max(i, u), o = Math.min(o, d), a = Math.max(a, f), s = Math.min(s, p);
		}
	}
	let f = d.filter(({ kind: e }) => e !== "unapplied");
	return {
		bounds: {
			left: i,
			top: a,
			right: o,
			bottom: s
		},
		hasConvexClip: c,
		contours: l,
		ellipses: u,
		hasCustomClip: f.length > 0,
		customClipInputs: d.flatMap(({ inputs: e }) => e),
		customClipReferences: d.flatMap(({ references: e }) => e),
		containsCustomOutline: (e) => f.every((t) => t.contains(e))
	};
}
function ls(e, t) {
	return t.left < t.right && t.top < t.bottom && e.left <= t.left && e.right >= t.right && e.top <= t.top && e.bottom >= t.bottom;
}
function us(e, t) {
	return e.left < t.right && t.left < e.right && e.top < t.bottom && t.top < e.bottom;
}
function ds(e, t) {
	return t === void 0 || !us(e, t) ? [e] : [
		e,
		{
			...e,
			top: t.bottom
		},
		{
			...e,
			right: t.left
		},
		{
			...e,
			left: t.right
		},
		{
			...e,
			bottom: t.top
		}
	];
}
function fs(e, t) {
	let { left: n, top: r, right: i, bottom: a } = e.getBoundingClientRect(), o = getComputedStyle(e), s = Math.max(0, (parseFloat(o.getPropertyValue("--ocelle-focus-offset")) || 0) + (parseFloat(o.getPropertyValue("--ocelle-focus-width")) || 0)), c = t === null ? s : s * Math.hypot(t.a, t.c), l = t === null ? s : s * Math.hypot(t.b, t.d);
	return {
		left: n - c,
		top: r - l,
		right: i + c,
		bottom: a + l
	};
}
function ps(e) {
	let t = es(e), n = getComputedStyle(e);
	if (n.visibility !== "visible" || n.opacity === "0" || t === void 0) return;
	let r = /^-?(?:\d+(?:\.\d*)?|\.\d+)px$/, i = n.getPropertyValue("--ocelle-focus-width").trim(), a = n.getPropertyValue("--ocelle-focus-offset").trim();
	if (!r.test(i) || !r.test(a)) return;
	let o = Math.max(0, Number.parseFloat(a) + Number.parseFloat(i)), { left: s, top: c, right: l, bottom: u } = e.getBoundingClientRect();
	if (!(s < l && c < u)) return;
	let d = o * t.x, f = o * t.y, p = {
		left: s - d,
		top: c - f,
		right: l + d,
		bottom: u + f
	};
	return gs(Object.values(p)) ? p : void 0;
}
function ms(e) {
	let { x: t, y: n, scale: r } = e;
	return Number.isFinite(t) && Number.isFinite(n) && Number.isFinite(r) && r > 0 ? e : {
		x: 0,
		y: 0,
		scale: 1
	};
}
function hs(e, t) {
	return {
		x: e.x * t.scale + t.x,
		y: e.y * t.scale + t.y
	};
}
function gs(e) {
	return e.find((e) => !Number.isFinite(e)) === void 0;
}
function _s(e) {
	let t = e.getScreenCTM();
	if (t === null || e.getClientRects().length === 0) return null;
	let n = DOMMatrix.fromMatrix(t).invertSelf();
	return gs(n.toFloat64Array()) ? n : null;
}
function vs(e, t) {
	let n = (t.left + t.right - e.left - e.right) / 2, r = (t.top + t.bottom - e.top - e.bottom) / 2;
	return {
		left: e.left + n,
		right: e.right + n,
		top: e.top + r,
		bottom: e.bottom + r
	};
}
function ys(e, t, n) {
	let r = [];
	for (let i of e) i.forEach((e, a) => {
		let o = i[a + 1] ?? i[0], s = o.y - e.y, c = e.x - o.x, l = s * e.x + c * e.y, u = Math.abs(s) * t + Math.abs(c) * n;
		r.push([
			0,
			1,
			e.y - n
		], [
			0,
			1,
			e.y + n
		], [
			s,
			c,
			l - u
		], [
			s,
			c,
			l + u
		]);
	});
	return r;
}
function* bs(e, t, n) {
	let r = [.../* @__PURE__ */ new Set([
		t,
		n,
		...e
	])].filter((e) => e >= t && e <= n).sort((e, t) => e - t), [, ...i] = r, a = t;
	for (let e of i) yield (a + e) / 2, a = e;
	yield* r;
}
function xs(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
function Ss(e, t, n) {
	return n * Math.sqrt(1 - (e / t) ** 2);
}
function Cs(e, t) {
	let n = (e.right - e.left) / 2, r = (e.bottom - e.top) / 2, i = t.bounds.left + n, a = t.bounds.right - n, o = t.bounds.top + r, s = t.bounds.bottom - r;
	if (o > s) return;
	for (let { x: e, y: c, radiusX: l, radiusY: u } of t.ellipses) {
		let t = Ss(Math.abs(xs(c, o, s) - c) + r, u, l) - n;
		i = Math.max(i, e - t), a = Math.min(a, e + t);
	}
	if (!(i <= a)) return;
	let c = t.ellipses.map(({ x: e, y: t }) => ({
		x: xs(e, i, a),
		y: xs(t, o, s)
	})), l = ys(t.contours, n, r);
	return l.push([
		0,
		1,
		o
	], [
		0,
		1,
		s
	]), {
		halfWidth: n,
		halfHeight: r,
		centers: c,
		rows(e) {
			let i = o, a = s;
			for (let { x: o, y: s, radiusX: c, radiusY: l } of t.ellipses) {
				let t = Ss(Math.abs(e - o) + n, c, l) - r;
				i = Math.max(i, s - t), a = Math.min(a, s + t);
			}
			return bs(l.map(([t, n, r]) => (r - t * e) / n), i, a);
		},
		columns() {
			return bs([...l.flatMap(([e, t, n], r) => l.slice(r).map(([r, i, a]) => (n * i - a * t) / (e * i - r * t))), ...c.map(({ x: e }) => e)], i, a);
		}
	};
}
function ws(e, t, n) {
	let r = Cs(e, n);
	if (r === void 0) return;
	let { halfWidth: i, halfHeight: a, centers: o } = r, s = (e, t) => ({
		left: e - i,
		top: t - a,
		right: e + i,
		bottom: t + a
	});
	for (let { x: e, y: t } of o) {
		let r = s(e, t);
		if (n.contains(r)) return r;
	}
	let c = (e) => {
		for (let t of r.rows(e)) {
			let r = s(e, t);
			if (n.contains(r)) return r;
		}
	}, l = c((t.left + t.right) / 2);
	if (l !== void 0) return l;
	for (let e of r.columns()) {
		let t = c(e);
		if (t !== void 0) return t;
	}
}
function Ts(e, t, n, r) {
	let i = (t) => {
		let n = e;
		for (let i = 1; i <= 8; i += 1) {
			let a = e + (t - e) * i / 8;
			if (r(a)) n = a;
			else {
				for (let e = 0; e < 6; e += 1) {
					let e = (n + a) / 2;
					r(e) ? n = e : a = e;
				}
				return n;
			}
		}
		return n;
	};
	return (i(t) + i(n)) / 2;
}
function Es(e, t, n, r, i) {
	let a = i?.bounds ?? n.bounds, o = (e) => ls(a, e) && (i?.contains(e) ?? (!n.hasConvexClip && n.contours.length === 0)) && n.containsCustomOutline(e);
	if (o(t)) return t;
	for (let t of r.slice(0, 12)) {
		let n = vs(e, t);
		if (o(n)) return n;
	}
	let s = (e.right - e.left) / 2, c = (e.bottom - e.top) / 2, l = a.left + s, u = a.right - s, d = a.top + c, f = a.bottom - c, p = 8, m = (e, t) => n.containsCustomOutline({
		left: e,
		right: e,
		top: t,
		bottom: t
	}), h = (t, n) => vs(e, {
		left: t,
		right: t,
		top: n,
		bottom: n
	}), g = [(d + f) / 2, ...Array.from({ length: 8 }, (e, t) => d + (f - d) * (t + .5) / 8)];
	for (let e of g) {
		let t, n = l;
		for (let r = 0; r <= 12; r += 1) {
			let i = l + (u - l) * (r + .5) / 12;
			if (r < 12 && m(i, e)) t ??= i, n = i;
			else if (t !== void 0) {
				let r = (t + n) / 2, i = h(r, e);
				if (o(i)) return i;
				if (p > 0) {
					--p;
					let n = m(r, e) ? r : t, i = xs(Ts(e, a.top, a.bottom, (e) => m(n, e)), d, f);
					if (m(n, i)) {
						let e = h(xs(Ts(n, a.left, a.right, (e) => m(e, i)), l, u), i);
						if (o(e)) return e;
					}
				}
				t = void 0;
			}
		}
	}
}
function Ds(e, t, n, r, i = []) {
	let a = _s(t);
	if (a === null) return null;
	let o = fs(n, t.getScreenCTM()), s = r?.hasCustomClip === !1 ? r : cs(t), c = r?.bounds ?? s.bounds, l = c.right - c.left >= o.right - o.left && c.bottom - c.top >= o.bottom - o.top, u = vs(o, l ? c : t.getBoundingClientRect()), d = u;
	"containsCustomOutline" in s && s.hasCustomClip ? l && (d = Es(o, u, s, i, r) ?? u) : r?.contains(u) === !1 && (d = i.map((e) => vs(o, e)).find((e) => r.contains(e)) ?? ws(o, u, r) ?? u);
	let f = new DOMPoint(d.left - o.left, d.top - o.top, 0, 0).matrixTransform(a), p = e.x + f.x, m = e.y + f.y;
	return gs([
		p,
		m,
		e.scale
	]) ? {
		x: p,
		y: m,
		scale: e.scale
	} : null;
}
function Os(e) {
	let t = _s(e), n = e.clientWidth, r = e.clientHeight;
	return t === null || n === 0 || r === 0 ? null : {
		inverse: t,
		width: n,
		height: r
	};
}
function ks(e, t) {
	let n = Os(t);
	if (n?.width !== e.width || n.height !== e.height) return !1;
	let r = n.inverse.toFloat64Array();
	return e.inverse.toFloat64Array().every((e, t) => e === r[t]);
}
function As(e, t) {
	return new DOMPoint(t.clientX, t.clientY).matrixTransform(e.inverse);
}
function js(e, t, n, r) {
	let i = t / 2, a = n / 2;
	return {
		x: i - (i - e.x) * r,
		y: a - (a - e.y) * r,
		scale: e.scale * r
	};
}
function Ms(e, t, n, r) {
	let i = e[0];
	if (i === void 0) return null;
	let a = e.reduce((e, { x: t }) => Math.min(e, t), i.x), o = e.reduce((e, { y: t }) => Math.min(e, t), i.y), s = t - 2 * r, c = n - 2 * r, l = 1;
	for (let t of e) {
		if (t.width > s || t.height > c) return null;
		t.x > a && (l = Math.min(l, (s - t.width) / (t.x - a))), t.y > o && (l = Math.min(l, (c - t.height) / (t.y - o)));
	}
	if (!(l > 0)) return null;
	let u = Math.max(...e.map(({ x: e, width: t }) => (e - a) * l + t)), d = Math.max(...e.map(({ y: e, height: t }) => (e - o) * l + t)), f = (t - u) / 2 - a * l, p = (n - d) / 2 - o * l;
	return gs([
		f,
		p,
		l
	]) ? {
		x: f,
		y: p,
		scale: l
	} : null;
}
// src/ocelle-workflow-canvas.ts
var Ns = /* @__PURE__ */ new Set([
	"ArrowLeft",
	"ArrowUp",
	"ArrowRight",
	"ArrowDown",
	"Home",
	"End"
]), Ps = { preventScroll: !0 }, Fs = [
	"top",
	"right",
	"bottom",
	"left"
], Y = {
	top: {
		x: 0,
		y: -1
	},
	right: {
		x: 1,
		y: 0
	},
	bottom: {
		x: 0,
		y: 1
	},
	left: {
		x: -1,
		y: 0
	}
}, Is = {
	top: "bottom",
	right: "left",
	bottom: "top",
	left: "right"
}, Ls = {
	top: {
		right: ["top"],
		bottom: ["top", "right"],
		left: ["left"]
	},
	right: { top: ["top"] },
	bottom: { top: ["bottom", "left"] },
	left: { top: ["left"] }
};
function X({ x: e, y: t }) {
	return `${String(e)} ${String(t)}`;
}
function Z(e, t, n) {
	return {
		x: e.x + t.x * n,
		y: e.y + t.y * n
	};
}
function Q(e, t, n = .5) {
	return t === "top" || t === "bottom" ? {
		x: e.left + (e.right - e.left) * n,
		y: e[t]
	} : {
		x: e[t],
		y: e.top + (e.bottom - e.top) * n
	};
}
function Rs(e, t, n, r) {
	let i = Q(e, t), a = Q(n, r);
	return i.x === a.x && i.y === a.y ? [Q(e, t, .25), Q(n, r, .75)] : [i, a];
}
function $(e) {
	let t = e.map(({ x: e }) => e), n = e.map(({ y: e }) => e);
	return {
		left: Math.min(...t),
		top: Math.min(...n),
		right: Math.max(...t),
		bottom: Math.max(...n)
	};
}
function zs({ left: e, top: t, right: n, bottom: r }, i) {
	let a = (e, t) => new DOMPoint(e, t).matrixTransform(i);
	return $([
		a(e, t),
		a(n, t),
		a(e, r),
		a(n, r)
	]);
}
function Bs({ left: e, top: t, right: n, bottom: r }, i) {
	return {
		left: e - i,
		top: t - i,
		right: n + i,
		bottom: r + i
	};
}
function Vs({ left: e, top: t, right: n, bottom: r }, { x: i, y: a }) {
	return {
		left: e + i,
		top: t + a,
		right: n + i,
		bottom: r + a
	};
}
function Hs(e) {
	return {
		left: Math.min(...e.map(({ left: e }) => e)),
		top: Math.min(...e.map(({ top: e }) => e)),
		right: Math.max(...e.map(({ right: e }) => e)),
		bottom: Math.max(...e.map(({ bottom: e }) => e))
	};
}
function Us({ x: e, y: t }, { width: n, height: r }) {
	return {
		left: e,
		top: t,
		right: e + n,
		bottom: t + r
	};
}
function Ws(e) {
	let t = e.getScreenCTM();
	if (t === null) return e.getBoundingClientRect();
	let n = e.getBBox(), r = (Number.parseFloat(getComputedStyle(e).strokeWidth) || 0) / 2;
	return zs(Bs(Us(n, n), r), t);
}
function Gs(e, t, n, r) {
	let i = n + n / 8;
	return {
		x: e.x + r % 3 * i,
		y: e.y + t + n / 8 + Math.floor(r / 3) * i
	};
}
function Ks(e) {
	let t = Q(e, "right", .25), n = Q(e, "right", .75), r = (e.bottom - e.top) / 2, i = Z(t, Y.right, r), a = Z(n, Y.right, r), o = {
		left: t.x,
		right: t.x + .75 * r,
		top: t.y,
		bottom: n.y
	};
	return {
		path: `M ${X(t)} C ${X(i)}, ${X(a)}, ${X(n)}`,
		bounds: o,
		tip: n,
		side: "right",
		clearance: r
	};
}
function qs(e, t, n, r, i) {
	let a = Is[n], o = Q(e, n), s = Q(t, a), c = r / 2, l = Z(o, Y[n], c), u = Z(s, Y[a], c), d = Z(s, Y[a], Math.min(c, i));
	return {
		path: `M ${X(o)} C ${X(l)}, ${X(u)}, ${X(d)} L ${X(s)}`,
		bounds: $([
			o,
			l,
			u,
			d,
			s
		]),
		tip: s,
		side: a,
		clearance: r
	};
}
function Js(e, t, n, r) {
	let i = n * 2, a = {
		left: Math.min(e.left, t.left),
		top: Math.min(e.top, t.top),
		right: Math.max(e.right, t.right),
		bottom: Math.max(e.bottom, t.bottom)
	}, o = Fs.find((t) => e[t] === a[t]);
	if (o === void 0) return;
	let s = t[o] === a[o] ? o : Fs.find((e) => t[e] === a[e]);
	if (s === void 0) return;
	let [c, l] = Rs(e, o, t, s), u = Z(c, Y[o], i), d = Z(l, Y[s], i), f = {
		top: {
			x: a.right + i,
			y: a.top - i
		},
		right: {
			x: a.right + i,
			y: a.bottom + i
		},
		bottom: {
			x: a.left - i,
			y: a.bottom + i
		},
		left: {
			x: a.left - i,
			y: a.top - i
		}
	}, p = [
		c,
		u,
		...(Ls[o][s] ?? []).map((e) => f[e]),
		d,
		l
	], m = {
		path: `M ${p.map(X).join(" L ")}`,
		bounds: $(p),
		tip: l,
		side: s,
		clearance: i
	}, h = (e) => {
		let { left: t, top: n, right: i, bottom: a } = $(e);
		return Math.min(t, n, r.width - i, r.height - a) >= 0;
	};
	if (h([...p, ...Ys(m, n)])) return m;
	for (let r of Fs) {
		let o = Y[r], s = o.x === 0, [c, l] = Rs(e, r, t, r), u = a[r] + (o.x + o.y) * i, d = (e) => s ? {
			x: e.x,
			y: u
		} : {
			x: u,
			y: e.y
		}, f = d(c), p = d(l), m = {
			x: o.y,
			y: o.x
		}, g = n / 2, _ = (e, t) => $([Z(e, m, g), Z(t, m, -g)]);
		if (us(_(c, f), t) || us(_(l, p), e)) continue;
		let v = [
			c,
			f,
			p,
			l
		], y = {
			path: `M ${v.map(X).join(" L ")}`,
			bounds: $(v),
			tip: l,
			side: r,
			clearance: i
		};
		if (h([...v, ...Ys(y, n)])) return y;
	}
	return m;
}
function Ys({ tip: e, side: t, clearance: n }, r) {
	let i = Y[t], a = Math.min(r, n), o = Z(e, i, a), s = {
		x: i.y,
		y: i.x
	};
	return [
		e,
		Z(o, s, a / 2),
		Z(o, s, -a / 2)
	];
}
var Xs = class {
	inputs = /* @__PURE__ */ new Set();
	references = /* @__PURE__ */ new Map();
	queued = !1;
};
P("ocelle-workflow-canvas", class extends j {
	static properties = {
		graph: { attribute: !1 },
		layout: { attribute: !1 },
		viewport: { attribute: !1 },
		selectedNodeId: { attribute: !1 },
		mode: { attribute: !1 }
	};
	static styles = [o`
      :host {
        display: block;
        min-inline-size: 0;
        block-size: calc(8 * var(--ocelle-target-min));
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([hidden]) {
        display: none;
      }

      .canvas {
        display: flex;
        flex-direction: column;
        inline-size: 100%;
        block-size: 100%;
      }

      .navigator {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-2);
        padding-block: calc(var(--ocelle-space-1) + var(--ocelle-focus-offset) + var(--ocelle-focus-width));
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .navigator > .clip-probe, .zoom-dock > .clip-probe, .command-panel > .clip-probe,
      .connection-editor .clip-probe, .relationship > .clip-probe {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
      }

      .control-clip-probe {
        overflow: visible;
      }

      .canvas-footer {
        display: flex;
        flex: 0 1 auto;
        flex-direction: row-reverse;
        justify-content: flex-end;
        align-items: flex-end;
        min-block-size: calc(var(--ocelle-target-min) + 2 * var(--ocelle-space-1));
        background-color: var(--ocelle-color-sheet);
      }

      .zoom-dock {
        position: relative;
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        box-sizing: border-box;
        min-inline-size: 0;
        max-inline-size: 100%;
        gap: var(--ocelle-space-1);
        padding: var(--ocelle-space-1) var(--ocelle-space-2);
        padding-block-end: calc(var(--ocelle-focus-width) + var(--ocelle-focus-offset));
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .zoom-dock button:enabled {
        cursor: pointer;
      }

      .zoom-dock button:focus-visible {
        z-index: 1;
      }

      .zoom-step span {
        position: absolute;
        visibility: hidden;
      }

      .zoom-step[value="out"]::before {
        content: "−";
      }

      .zoom-step[value="in"]::before {
        content: "+";
      }

      .zoom-dock button:disabled {
        color: var(--ocelle-color-ink-muted);
      }

      label {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--ocelle-space-2);
        min-inline-size: 0;
      }

      .control {
        /* Native scrolling rounds to whole pixels. Stay just below half a pixel
           of extra clearance so an already flush outline never moves its pane. */
        scroll-margin: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width) + 0.49 * var(--ocelle-border-width));
        box-sizing: border-box;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        max-inline-size: 100%;
        padding: var(--ocelle-space-2);
        border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
        border-radius: var(--ocelle-radius-2);
        color: inherit;
        background-color: inherit;
        font: inherit;
      }

      .commands {
        order: 1;
        margin-inline-start: auto;
      }

      summary,
      .command-panel button {
        cursor: pointer;
      }

      .command-panel {
        --canvas-panel-block-limit: initial;
        --canvas-editor-block-limit: initial;
        position: absolute;
        z-index: 1;
        inset-block-start: 100%;
        inset-inline-end: 0;
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
        inline-size: calc(8 * var(--ocelle-target-min));
        max-inline-size: 100%;
        max-block-size: var(--canvas-panel-block-limit, var(--canvas-editor-block-limit, none));
        overflow: auto;
        padding: var(--ocelle-space-2);
        border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
        background-color: var(--ocelle-color-sheet);
      }

      .commands:not([open]) > .command-panel {
        display: none;
      }

      .move-position {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
      }

      .move-position input {
        inline-size: calc(2 * var(--ocelle-target-min));
      }

      .map {
        display: block;
        inline-size: 100%;
        flex: 1;
        min-block-size: 0;
        overflow: hidden;
        background-color: var(--ocelle-color-sheet);
        touch-action: none;
      }

      .paint-units {
        width: var(--ocelle-space-6);
        height: var(--ocelle-space-2);
      }

      .grid, .edge-arrow {
        pointer-events: none;
      }

      .grid-dot {
        fill: var(--ocelle-color-rule);
        r: var(--ocelle-border-width);
      }

      .relationships, .empty {
        box-sizing: border-box;
        flex: 1;
        min-inline-size: 0;
        margin: 0;
        padding: var(--ocelle-space-2);
        color: var(--ocelle-color-ink);
        background-color: var(--ocelle-color-sheet);
      }

      .relationships {
        display: flex;
        flex-wrap: wrap;
        align-self: stretch;
        gap: var(--ocelle-space-2);
        padding-block: calc(var(--ocelle-focus-offset) + var(--ocelle-focus-width) + var(--ocelle-border-width));
        max-block-size: calc(4 * var(--ocelle-target-min));
        overflow: auto;
        list-style: none;
        /* Keep nearby SVG cards out of the list text's compositing context. */
        isolation: isolate;
      }

      .relationship {
        position: relative;
        display: flex;
        flex: 1 1 calc(5 * var(--ocelle-target-min));
        align-items: center;
        justify-content: space-between;
        gap: var(--ocelle-space-2);
        min-inline-size: 0;
        overflow-wrap: anywhere;
      }

      .relationship > .control {
        flex: none;
        max-inline-size: none;
        padding-inline: var(--ocelle-space-1);
        white-space: nowrap;
      }

      .edge {
        fill: none;
        stroke: var(--ocelle-color-ink-muted);
        stroke-width: var(--ocelle-border-width);
        pointer-events: none;
      }

      .edge-arrow {
        fill: var(--ocelle-color-ink-muted);
      }

      .move-handle, .outcome-handle {
        width: var(--ocelle-target-min);
        height: var(--ocelle-target-min);
        visibility: hidden;
        pointer-events: none;
        fill: transparent;
        stroke: transparent;
        stroke-width: var(--ocelle-border-width);
        forced-color-adjust: none;
        cursor: grab;
      }

      .move-handle[data-ready], .outcome-handle[data-ready] {
        visibility: visible;
        pointer-events: all;
      }

      .move-handle:active, .outcome-handle:active {
        cursor: grabbing;
      }

      .move-mark, .outcome-mark, .connection-preview {
        fill: none;
        stroke: var(--ocelle-color-control-border);
        stroke-width: var(--ocelle-border-width);
        pointer-events: none;
      }

      .move-mark, .outcome-mark {
        stroke: var(--ocelle-color-ink-muted);
      }

      .move-handle:not([data-ready]) + .move-mark,
      .outcome-handle:not([data-ready]) + .outcome-mark {
        visibility: hidden;
      }

      .connection-editor, .connection-basis, .connection-choices {
        display: flex;
        flex-wrap: wrap;
        gap: var(--ocelle-space-2);
        box-sizing: border-box;
        min-inline-size: 0;
        inline-size: 100%;
      }

      .connection-basis > .connection-choices {
        inline-size: auto;
      }

      .command-panel:has(.connection-editor) {
        --canvas-editor-block-limit: calc(8 * var(--ocelle-target-min));
      }

      .connection-current {
        margin: 0;
        inline-size: 100%;
      }

      .connection-editor .control {
        position: relative;
        overflow-wrap: anywhere;
      }

      foreignObject {
        overflow: visible;
      }

      .focus-bounds {
        /* Hidden markers still report geometric intersections. */
        visibility: hidden;
        fill: none;
        pointer-events: none;
      }

      foreignObject[hidden] {
        display: none;
      }

      .face {
        inline-size: calc(4 * var(--ocelle-target-min));
        /* Keep the map grid out of the card text's compositing context. */
        isolation: isolate;
      }

      @media (forced-colors: active) {
        .navigator, .map, .relationships, .empty, .canvas-footer, .zoom-dock {
          color: CanvasText;
          background-color: Canvas;
        }

        .control {
          border-color: ButtonText;
        }

        .zoom-dock button:disabled {
          color: GrayText;
        }

        .edge, .move-mark, .outcome-mark, .connection-preview {
          stroke: CanvasText;
        }

        .edge-arrow {
          fill: CanvasText;
        }

        .grid {
          display: none;
        }

        .command-panel {
          background-color: Canvas;
          border-color: ButtonText;
          fill: ButtonFace;
          stroke: ButtonText;
        }
      }
    `, Ve];
	#e = Wa({
		nodes: [],
		connections: []
	}, []);
	#t = /* @__PURE__ */ new Map();
	#n = {
		gridPitch: 0,
		arrowSize: 0
	};
	#r = {
		width: 0,
		height: 0
	};
	#i = null;
	#a = null;
	#o = 0;
	#s = 0;
	#c = null;
	#l = null;
	#u = null;
	#d = null;
	#f = null;
	#p = /* @__PURE__ */ new Set();
	#m = () => {
		this.#Ve();
	};
	#h = /* @__PURE__ */ new Set();
	#g = new ResizeObserver(() => {
		this.#Ve();
	});
	#_ = new IntersectionObserver(() => {
		this.#Ve();
	}, { threshold: [0, 1] });
	#v = new MutationObserver(() => {
		this.#Ke();
	});
	#y = new MutationObserver((e) => {
		this.#Je(e);
	});
	#b = new Xs();
	#x = /* @__PURE__ */ new WeakSet();
	#S;
	#C = null;
	#w = null;
	#T;
	#E = null;
	#D = !1;
	#O = null;
	#k = null;
	#A = null;
	#j = null;
	#M = new CSSStyleSheet();
	constructor() {
		super(), this.graph = {
			nodes: [],
			connections: []
		}, this.layout = [], this.viewport = {
			x: 0,
			y: 0,
			scale: 1
		}, this.selectedNodeId = null, this.mode = "read-only";
	}
	connectedCallback() {
		super.connectedCallback(), this.#S = new AbortController();
		let { signal: e } = this.#S;
		this.addEventListener("click", this.#Qe, {
			capture: !0,
			signal: e
		}), this.addEventListener("focusin", this.#$e, {
			capture: !0,
			signal: e
		}), this.addEventListener("focusout", this.#et, { signal: e }), this.renderRoot.addEventListener("focusin", this.#tt, {
			capture: !0,
			signal: e
		}), this.renderRoot.addEventListener("focusout", this.#tt, { signal: e }), this.addEventListener("keydown", this.#nt, { signal: e }), this.ownerDocument.addEventListener("keydown", this.#we, { signal: e }), this.ownerDocument.defaultView?.addEventListener("resize", this.#m, { signal: e }), this.ownerDocument.defaultView?.addEventListener("scroll", this.#m, { signal: e }), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.#Te(), this.#S?.abort(), this.#g.disconnect(), this.#_.disconnect(), this.#v.disconnect(), this.#y.disconnect(), this.#b = new Xs(), this.#p.clear(), this.#h.clear(), this.#je(), this.#ne(!1), this.#j = null, this.#c = null, this.#f = null;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.#M.replaceSync(".canvas .command-panel {}"), e.adoptedStyleSheets = [...e.adoptedStyleSheets, this.#M], e;
	}
	willUpdate(e) {
		let t = this.#Pe()?.node.nodeId;
		t !== void 0 && (this.#f ??= {
			id: t,
			order: this.#Q
		}), this.#C !== null && !this.#_e(this.#C) && this.#Te(), this.#E !== null && !this.#Oe(this.#E) && this.#je(), this.#D && !this.#re() && this.#se();
		let n = this.shadowRoot?.activeElement;
		if (e.has("mode") && this.mode !== "author" && this.#a !== null && n instanceof HTMLElement && n.closest(".move-position") !== null) {
			this.#f = {
				id: this.#a,
				order: this.#Q
			};
			let e = this.renderRoot.querySelector("details.commands");
			e instanceof HTMLDetailsElement && (e.open = !1);
		}
		if (e.has("graph") || e.has("layout")) {
			this.#e = Wa(this.graph, this.layout);
			let e = new Set(this.#Q);
			this.#i !== null && !e.has(this.#i) && (this.#i = null), this.#a !== null && e.has(this.#a) || (this.#a = this.#e.nodes[0]?.id ?? null), this.#ot(n);
			let t = this.#c;
			if (t !== null) {
				if (t.relationship !== null) this.#st(t.nodeId, t.relationship) || (this.#c = null);
				else if (!this.#e.positions.has(t.nodeId)) {
					this.#c = null;
					let { initiator: e } = t;
					!this.#$ && e !== null && this.shadowRoot?.activeElement === e && this.#Ze(e.parentElement, "select");
				}
			}
			for (let t of this.#t.keys()) e.has(t) || this.#t.delete(t);
		}
	}
	updated() {
		let e = this.renderRoot.querySelector("select");
		e !== null && this.#a !== null && (e.value = this.#a);
		let t = this.renderRoot.querySelectorAll("ocelle-workflow-node");
		Promise.all([...t].map((e) => e.updateComplete)).then(this.#m);
	}
	#N(e, t, n) {
		let { compact: r } = e, i = this.#R(e.id), a = i === void 0 ? {
			x: 0,
			y: 0
		} : hs(i, n), o = this.#t.get(e.id);
		return O`
      <foreignObject x=${a.x} y=${a.y} width=${o?.width ?? 1} height=${o?.height ?? 1}
        ?hidden=${i === void 0}>
        ${D`<div class="face" inert aria-hidden="true">
          <ocelle-workflow-node .nodeId=${e.id} .label=${e.label} .kind=${e.kind}
            .accountableRole=${e.accountableRole} .outcomes=${e.outcomes.map(({ label: e }) => e)}
            .selected=${e.id === this.selectedNodeId} .waiting=${e.waiting === !0} .invalid=${e.invalid === !0}
            .presentation=${r === void 0 ? null : "compact"} .typeLabel=${r?.typeLabel ?? null}
            .icon=${r?.icon ?? null} .iconTint=${r?.iconTint ?? null}
            aria-label=${t || A}>
            ${e.status ? D`<span slot="status">${e.status}</span>` : A}
          </ocelle-workflow-node>
        </div>`}
      </foreignObject>
      <rect class="focus-bounds" aria-hidden="true"></rect>
      ${this.mode === "author" && i !== void 0 ? O`
        ${this.#P(e, a, o)}
        ${this.#F(e, a, o)}` : A}`;
	}
	#P(e, t, n) {
		let r = n?.width ?? 1, i = t.x + r, { y: a } = t, o = r / 4, s = i + o / 2, c = a + o / 2, l = o / 5, u = [
			{
				x: s - l,
				y: c
			},
			{
				x: s + l,
				y: c
			},
			{
				x: s,
				y: c
			},
			{
				x: s,
				y: c - l
			},
			{
				x: s,
				y: c + l
			}
		];
		return O`<rect class="move-handle" aria-hidden="true" data-node-id=${e.id} x=${i} y=${a}>
      <title>Drag to move ${e.label}</title>
    </rect><polyline class="move-mark" aria-hidden="true" points=${u.map(X).join(" ")}></polyline>`;
	}
	#F(e, t, n) {
		let r = (n?.width ?? 1) / 4;
		return O`<g class="outcome-handles" aria-hidden="true">
      ${za(e.outcomes, ({ id: e }) => e, ({ id: i, label: a }, o) => {
			let { x: s, y: c } = Gs(t, n?.height ?? 1, r, o), l = c + r / 2, u = s + 3 * r / 4, d = u - r / 6;
			return O`<rect class="outcome-handle" aria-hidden="true" data-node-id=${e.id} data-outcome-id=${i} x=${s} y=${c}>
          <title>Connect ${a} (${i})</title>
        </rect><polyline class="outcome-mark" points=${`${String(s + r / 4)},${String(l)} ${String(u)},${String(l)} ${String(d)},${String(l - r / 6)} ${String(u)},${String(l)} ${String(d)},${String(l + r / 6)}`}></polyline>`;
		})}
    </g>`;
	}
	#I() {
		let e = this.#E;
		if (e === null) return A;
		let { x: t, y: n, width: r, height: i } = e.handle.getBBox();
		return O`<path class="connection-preview" d=${`M ${String(t + r / 2)} ${String(n + i / 2)} L ${String(e.point.x)} ${String(e.point.y)}`}></path>`;
	}
	get #L() {
		let e = ms(this.viewport);
		return this.#C?.nodeId === null && this.#w !== null ? {
			...this.#w,
			scale: e.scale
		} : e;
	}
	#R(e) {
		return this.#C?.nodeId === e && this.#w !== null ? this.#w : this.#e.positions.get(e);
	}
	#z(e, t) {
		let n = this.#R(e);
		if (n !== void 0) return Us(hs(n, t), this.#t.get(e) ?? {
			width: 1,
			height: 1
		});
	}
	#B(e, t, n, r, i, a = this.#n.arrowSize, o = this.#r) {
		if (n === void 0 || r === void 0) return;
		if (e === t) return Ks(n);
		if (ls(n, r) && i.find(({ id: n }) => n === e || n === t)?.id === t) return;
		let s = r.left - n.right, c = n.left - r.right, l = r.top - n.bottom, u = n.top - r.bottom, d = Math.max(s, c), f = Math.max(d, Math.max(l, u));
		return f < Math.max(Number.MIN_VALUE, a / 2) ? Js(n, r, a, o) : qs(n, r, f === d ? f === s ? "right" : "left" : f === l ? "bottom" : "top", f, a);
	}
	#V(e, t, n, r) {
		let i = this.#B(e, t, this.#z(e, n), this.#z(t, n), r);
		return i === void 0 ? A : O`<path class="edge" d=${i.path}></path>
      <polygon class="edge-arrow" points=${Ys(i, this.#n.arrowSize).map(X).join(" ")}></polygon>`;
	}
	#H(e) {
		let { gridPitch: t } = this.#n;
		return O`<defs>
      <rect class="paint-units"></rect>
      <pattern id="workflow-grid" patternUnits="userSpaceOnUse" width=${t} height=${t}
        patternTransform=${`translate(${X(e)}) scale(${String(e.scale)})`}>
        <circle class="grid-dot" cx=${t / 2} cy=${t / 2}></circle>
      </pattern>
    </defs>
    <rect class="grid" aria-hidden="true" width="100%" height="100%" fill="url(#workflow-grid)"></rect>`;
	}
	#U(e) {
		let t = this.mode === "author" && this.#e.nodes.some(({ outcomes: e }) => e.length > 0);
		if (this.#e.positions.size === 0 && !t) return A;
		let n = this.#a, r = n === null ? void 0 : this.#e.positions.get(n), i = this.renderRoot.querySelector("details.commands");
		return D`
      <details class="commands" @toggle=${this.#ee}>
        <summary class="control">Canvas controls</summary>
        ${i?.open ? D`<div class="command-panel" role="group" aria-label="Canvas controls">
          ${this.#D ? A : D`
          <button type="button" class="control" value="left" @click=${this.#ue}>Pan left</button>
          <button type="button" class="control" value="right" @click=${this.#ue}>Pan right</button>
          <button type="button" class="control" value="up" @click=${this.#ue}>Pan up</button>
          <button type="button" class="control" value="down" @click=${this.#ue}>Pan down</button>
          ${this.mode === "author" ? za([r], () => n, () => D`
            <form class="move-position" data-node-id=${n ?? A} @submit=${this.#ge}>
              <label>X position <input class="control" name="x" type="number" step="any" required
                .value=${r === void 0 ? A : String(r.x)} ?disabled=${r === void 0}></label>
              <label>Y position <input class="control" name="y" type="number" step="any" required
                .value=${r === void 0 ? A : String(r.y)} ?disabled=${r === void 0}></label>
              <button class="control" type="submit" ?disabled=${r === void 0}>Move step</button>
            </form>`) : A}
          `}
          ${t ? D`<button class="control connection-trigger" type="button"
            aria-expanded=${this.#D} @click=${this.#te}>Edit connection</button>` : A}
          ${this.#D ? this.#W(e) : A}
        </div>` : A}
      </details>`;
	}
	#W(e) {
		let t = this.#e.nodes, n = t.find(({ id: e }) => e === this.#O), r = this.#k, i = t.filter(({ outcomes: e }) => e.length > 0), a = n?.outcomes ?? [], o = r?.destinationId == null ? t : t.filter(({ id: e }) => e === r.destinationId), s = t.find(({ id: e }) => e === r?.currentDestinationId), c = (t) => `${t.label} ${e(t)}`.trim();
		return D`<div class="connection-editor" role="group" aria-label="Edit outcome connections">
      <div class="connection-basis">
        <div class="connection-choices" role="group" aria-label="Source step">
        ${za(n === void 0 ? i : [n], ({ id: e }) => e, (e) => D`
          <button class="control" type="button" data-source-id=${e.id} aria-pressed=${e === n}
            @click=${(t) => {
			this.#ie(e.id, t.currentTarget);
		}}>
            ${c(e)}
          </button>`)}
      </div>
      ${n === void 0 ? A : D`
        <div class="connection-choices" role="group" aria-label="Named outcome">
          ${za(a.filter(({ id: e }) => r === null || r.outcomeId === e), ({ id: e }) => e, ({ id: e, label: t }) => D`
            <button class="control" type="button" data-outcome-id=${e} aria-pressed=${r?.outcomeId === e}
              @click=${() => {
			this.#ae(e);
		}}>
              ${a.filter((e) => e.label === t).length > 1 ? `${t} (${e})` : t}
            </button>`)}
        </div>`}
      </div>
      ${r === null ? A : D`
        <p class="connection-current">${s === void 0 ? "No connection" : `Connected to ${c(s)}`}</p>
        <div class="connection-choices" role="group" aria-label="Destination step">
          ${za(o, ({ id: e }) => e, (e) => D`
            <button class="control" type="button" data-destination-id=${e.id} aria-pressed=${e.id === r.destinationId}
              @click=${() => {
			this.#oe(e.id);
		}}>${c(e)}</button>`)}
        </div>
        <button class="control" type="button" ?disabled=${r.destinationId === null || r.destinationId === r.currentDestinationId}
          @click=${() => {
			this.#ce(!1);
		}}>Apply connection</button>
        ${r.currentDestinationId === null ? A : D`
          <button class="control" type="button" @click=${() => {
			this.#ce(!0);
		}}>Disconnect connection</button>
        `}
      `}
    </div>`;
	}
	#G(e) {
		let { nodes: t, positions: n, relationships: r } = this.#e;
		if (t.length === 0) return D`<p class="empty" id="empty-label" role="status">No workflow steps</p>`;
		if (r.length === 0) return A;
		let i = (t) => `${t.label}${e(t, " ")}`;
		return D`<ul class="relationships" role="list" aria-label="Outcome connections" @scroll=${this.#m}>
      ${za(r, ({ source: e, outcome: t }) => JSON.stringify([e.id, t.id]), (e) => {
			let { source: t, outcome: r, destination: a } = e, o = i(t), s = i(a), c = t.outcomes.some(({ id: e, label: t }) => e !== r.id && t === r.label) ? `${r.label} (${r.id})` : r.label;
			return D`<li class="relationship">
          <span>${`${o} · ${c} → ${s}`}</span>
          <button class="control" type="button" aria-label=${`Follow ${s} from ${o} via ${c}`}
            data-follow-source=${t.id} data-follow-outcome=${r.id}
            ?disabled=${!n.has(a.id)} @blur=${this.#it}
            @click=${(t) => {
				this.#ct(t, a.id, e);
			}}>Follow</button>
        </li>`;
		})}
    </ul>`;
	}
	render() {
		this.#l = this.viewport, this.#u = this.graph, this.#d = this.layout;
		let { nodes: e, drawableConnections: t } = this.#e, n = this.#L, r = /* @__PURE__ */ new Map();
		for (let { label: t } of e) r.set(t, (r.get(t) ?? 0) + 1);
		let i = (e, t = "") => (r.get(e.label) ?? 0) > 1 ? `${t}(${e.accountableRole}, ${e.kind}, ${e.id})` : "", a = this.#Z(e);
		return D`
      <div class="canvas">
        <div class="navigator">
          ${this.#U(i)}
          <label>Step
            <select class="control" aria-describedby=${e.length === 0 ? "empty-label" : A} @change=${this.#rt}>
              ${e.map((e) => D`<option value=${e.id}>
                ${e.label} ${i(e)}
              </option>`)}
            </select>
          </label>
          <button class="control" type="button" ?disabled=${!this.#$}
            @click=${this.#ct} @blur=${this.#it}>Reveal step</button>
        </div>
        <svg class="map"
          @pointerdown=${this.#ve} @pointermove=${this.#xe} @pointerup=${this.#Se}
          @pointercancel=${this.#Ce} @lostpointercapture=${this.#Ce}>
          ${this.#H(n)}
          <g aria-hidden="true">
            ${t.map(({ source: e, destination: t }) => this.#V(e.id, t.id, n, a))}
            ${this.#I()}
          </g>
          ${za(a, ({ id: e }) => e, (e) => this.#N(e, i(e), n))}
        </svg>
        <div class="canvas-footer">
          ${this.#G(i)}
          <div class="zoom-dock" role="group" aria-label="Zoom and fit">
            <button type="button" class="control zoom-step" value="out" aria-label="Zoom out" @click=${this.#ue}><span>Zoom out</span></button>
            <button type="button" class="control" value="fit" disabled @click=${this.#ue}>Fit</button>
            <button type="button" class="control zoom-step" value="in" aria-label="Zoom in" @click=${this.#ue}><span>Zoom in</span></button>
          </div>
        </div>
      </div>`;
	}
	get #K() {
		return this.renderRoot.querySelector("svg.map");
	}
	get #q() {
		return this.renderRoot.querySelector(".navigator");
	}
	get #J() {
		return this.#q?.querySelector("details[open] .command-panel") ?? null;
	}
	get #Y() {
		let e = this.#J;
		if (!e?.checkVisibility({ visibilityProperty: !0 })) return;
		let t = e.getBoundingClientRect();
		return Math.min(t.width, t.height) > 0 ? t : void 0;
	}
	get #X() {
		return this.renderRoot.querySelector(".zoom-dock");
	}
	#Z(e) {
		let t = e.find(({ id: e }) => e === this.#i);
		return t === void 0 ? e : [...e.filter((e) => e !== t), t];
	}
	get #Q() {
		return this.#e.nodes.map(({ id: e }) => e);
	}
	get #$() {
		return this.#a !== null && this.#e.positions.has(this.#a);
	}
	#ee() {
		this.renderRoot.querySelector("details.commands")?.open === !1 && this.#ne(!1), this.requestUpdate();
	}
	#te(e) {
		this.mode === "author" && (this.#ne(!this.#D), this.#A = e.currentTarget, this.requestUpdate());
	}
	#ne(e) {
		this.#D = e, this.#O = null, this.#k = null, this.#A = null;
	}
	#re() {
		return this.mode === "author" ? this.#k === null ? this.#O === null || this.graph.nodes.some(({ id: e, outcomes: t }) => e === this.#O && t.length > 0) : Ha(this.graph, this.#k) : !1;
	}
	#ie(e, t) {
		this.#re() && this.graph.nodes.some((t) => t.id === e && t.outcomes.length > 0) && (this.#O = this.#O === e ? null : e, this.#A = this.#O === null ? this.renderRoot.querySelector("button.connection-trigger") : t, this.#k = null, this.requestUpdate());
	}
	#ae(e) {
		this.#re() && this.#O !== null && (this.#k = this.#k?.outcomeId === e ? null : Va(this.graph, this.#O, e), this.requestUpdate());
	}
	#oe(e) {
		let t = this.#k;
		t !== null && this.#re() && this.graph.nodes.some((t) => t.id === e) && (this.#k = {
			...t,
			destinationId: t.destinationId === e ? null : e
		}, this.requestUpdate());
	}
	#se() {
		let e = this.shadowRoot?.activeElement;
		e instanceof HTMLElement && e.closest(".connection-editor, .connection-trigger") !== null && (this.#j = {
			sourceId: this.#O,
			order: this.#Q,
			initiator: this.#A,
			previous: e
		});
		let t = this.#O === null || this.graph.nodes.some(({ id: e }) => e === this.#O), n = this.mode === "author" && t;
		if (!n) {
			let e = this.renderRoot.querySelector("details.commands");
			e !== null && (e.open = !1);
		}
		this.#ne(n), this.requestUpdate();
	}
	#ce(e) {
		let t = this.#k;
		if (t === null) return;
		if (!this.#re()) {
			this.#se();
			return;
		}
		let n = Ua(t, e);
		if (n === null) return;
		let r = this.shadowRoot?.activeElement;
		if (this.#ne(!1), this.#le(n), r?.closest(".connection-editor") && this.shadowRoot?.activeElement === r) {
			let e = this.renderRoot.querySelector("button.connection-trigger");
			e !== null && this.#Xe(e) ? e.focus(Ps) : this.#Ze(this.#q);
		}
		this.requestUpdate();
	}
	#le(e) {
		this.dispatchEvent(new CustomEvent("ocelle-workflow-canvas-connection-request", {
			detail: e,
			bubbles: !0,
			composed: !0
		}));
	}
	#ue(e) {
		let t = e.currentTarget, n = this.#K;
		if (!(t instanceof HTMLButtonElement) || n === null || t.disabled) return;
		let r = ms(this.viewport), i;
		switch (t.value) {
			case "left":
				i = {
					...r,
					x: r.x - 64
				};
				break;
			case "right":
				i = {
					...r,
					x: r.x + 64
				};
				break;
			case "up":
				i = {
					...r,
					y: r.y - 64
				};
				break;
			case "down":
				i = {
					...r,
					y: r.y + 64
				};
				break;
			case "in":
				i = js(r, n.clientWidth, n.clientHeight, 1.25);
				break;
			case "out":
				i = js(r, n.clientWidth, n.clientHeight, .8);
				break;
			case "fit": {
				let e = this.#de(n);
				e !== null && (this.#me(e), this.#de(n));
				return;
			}
			default: return;
		}
		this.#me(i);
	}
	#de(e) {
		if (this.graph !== this.#u) return null;
		let t = this.#X, n = t?.querySelector("button[value=\"fit\"]");
		if (t === null || n == null) return null;
		let r = this.#fe(e), i = r === null;
		if (n.disabled === i) return r;
		let a = this.shadowRoot?.activeElement === n;
		return n.disabled = i, i && a && this.#Ge(n, () => {
			let e = [...t.querySelectorAll("button:enabled")].find((e) => this.#Xe(e));
			e === void 0 ? this.#Ze(this.#q) : e.focus(Ps);
		}), r;
	}
	#fe(e) {
		let t = this.layout === this.#d ? this.#e : Wa(this.graph, this.layout), n = Os(e);
		if (n === null) return null;
		let r = n.inverse, i = {
			width: n.width,
			height: n.height
		}, a = e.getScreenCTM(), o = this.#q, s = e.querySelector(".paint-units");
		if (a === null || o === null || s === null) return null;
		let c = Number.parseFloat(getComputedStyle(s).height) || 0, l = Number.parseFloat(getComputedStyle(e).getPropertyValue("--ocelle-border-width")) || 0, u = l / 2, d = Number.parseFloat(getComputedStyle(o).paddingInlineStart) || 0, f = new Set(t.drawableConnections.filter(({ source: e, destination: t }) => e.id === t.id).map(({ source: e }) => e.id)), p = this.#pe(e, t.positions, f, {
			transform: a,
			inverse: r,
			arrowSize: c,
			routeStroke: u
		});
		if (p === null) return null;
		let m = this.#Z(t.nodes), h = this.#Y;
		return this.#ze(e, (e) => {
			let n = zs(e.bounds, r), o = {
				left: Math.max(0, n.left),
				top: Math.max(0, n.top),
				right: Math.min(i.width, n.right),
				bottom: Math.min(i.height, n.bottom)
			}, s = Math.min(...p.map(({ footprint: e }) => e.left)), f = Math.min(...p.map(({ footprint: e }) => e.top)), g = p.map(({ position: e, footprint: t }) => ({
				...e,
				width: t.right - s,
				height: t.bottom - f
			})), _ = (n) => {
				let r = /* @__PURE__ */ new Map(), o = (t) => {
					let n = zs(t, a);
					return e.contains(n) && (h === void 0 || !us(h, n));
				};
				for (let { id: e, position: t, face: i, parts: a } of p) {
					let s = hs(t, n);
					if (a.some((e) => !o(Vs(e, s)))) return !1;
					r.set(e, Us(s, i));
				}
				for (let { source: e, destination: n } of t.drawableConnections) {
					let t = this.#B(e.id, n.id, r.get(e.id), r.get(n.id), m, c, i);
					if (t !== void 0 && (!o(Bs(t.bounds, u)) || !o($(Ys(t, c))))) return !1;
				}
				return !0;
			}, v = ds(o, h === void 0 ? void 0 : zs(h, r)), y = Math.max(d, 2 * c + u), b = /* @__PURE__ */ new Set([
				d,
				y,
				l
			]);
			for (let { left: e, top: t, right: n, bottom: r } of v) for (let i of b) {
				let a = Ms(g, n - e, r - t, i);
				if (a === null) continue;
				let o = {
					x: a.x + e - s,
					y: a.y + t - f,
					scale: a.scale
				};
				if (_(o)) return o;
			}
			return null;
		});
	}
	#pe(e, t, n, { transform: r, inverse: i, arrowSize: a, routeStroke: o }) {
		let s = this.mode === "author" ? e.querySelector(".move-handle") : null, c = s?.getBBox();
		if (this.mode === "author" && (c === void 0 || c.width === 0 || c.height === 0)) return null;
		let l = s === null ? 0 : (Number.parseFloat(getComputedStyle(s).strokeWidth) || 0) / 2, u = new Map(this.#Ne().map((e) => [e.node.nodeId, e])), d = [];
		for (let [e, s] of t) {
			let t = u.get(e);
			if (t === void 0) return null;
			let f = {
				width: t.face.offsetWidth,
				height: t.face.offsetHeight
			};
			if (Math.min(f.width, f.height) === 0) return null;
			let p = {
				x: 0,
				y: 0
			}, m = Us(p, f), h = zs(fs(t.button, r), i), g = t.object, _ = [m, Vs(h, {
				x: -g.x.baseVal.value,
				y: -g.y.baseVal.value
			})];
			c !== void 0 && (_.push(Bs(Us({
				x: f.width,
				y: 0
			}, c), l)), t.node.outcomes.forEach((e, t) => {
				let n = Gs(p, f.height, f.width / 4, t);
				_.push(Bs(Us(n, c), l));
			}));
			let v = [..._];
			if (n.has(e)) {
				let e = Ks(m);
				v.push(Bs(e.bounds, o), $(Ys(e, a)));
			}
			d.push({
				id: e,
				position: s,
				face: f,
				footprint: Hs(v),
				parts: _
			});
		}
		return d;
	}
	#me(e) {
		ms(e) === e && this.dispatchEvent(new CustomEvent("ocelle-workflow-canvas-viewport-request", {
			detail: { viewport: e },
			bubbles: !0,
			composed: !0
		}));
	}
	#he(e, t) {
		this.mode === "author" && [t.x, t.y].every(Number.isFinite) && this.dispatchEvent(new CustomEvent("ocelle-workflow-canvas-position-request", {
			detail: {
				nodeId: e,
				position: t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	#ge(e) {
		e.preventDefault();
		let t = e.currentTarget;
		if (!(t instanceof HTMLFormElement)) return;
		let n = this.graph.nodes.find(({ id: e }) => e === t.dataset.nodeId);
		if (n === void 0) return;
		let r = this.layout.find(({ nodeId: e }) => e === n.id);
		if (r === void 0) return;
		let i = t.querySelector("input[name=\"x\"]"), a = t.querySelector("input[name=\"y\"]");
		if (i === null || a === null) return;
		let o = {
			x: i.valueAsNumber,
			y: a.valueAsNumber
		};
		i.value = String(r.x), a.value = String(r.y), (o.x !== r.x || o.y !== r.y) && this.#he(n.id, o);
	}
	#_e(e) {
		return this.viewport === e.suppliedView && this.layout === e.layout && this.graph === e.graph && (e.nodeId === null || this.mode === "author");
	}
	#ve(e) {
		let t = e.currentTarget, n = e.target;
		if (!(t instanceof SVGSVGElement) || this.#C !== null || this.#E !== null || !e.isPrimary || e.button !== 0) return;
		if (n instanceof SVGRectElement && n.matches(".outcome-handle")) {
			this.#De(t, n, e);
			return;
		}
		let r = ms(this.viewport), i = null, a = r, o = null;
		if (n !== t) {
			if (this.mode !== "author" || !(n instanceof SVGRectElement) || !n.matches(".move-handle") || (this.#Ve(), !n.hasAttribute("data-ready"))) return;
			let e = n.dataset.nodeId, r = this.layout.find(({ nodeId: t }) => t === e);
			if (e === void 0 || r === void 0 || !this.graph.nodes.some((t) => t.id === e)) return;
			let s = this.#Ne().find(({ node: t }) => t.nodeId === e);
			if (s === void 0) return;
			o = {
				action: fs(s.button, t.getScreenCTM()),
				handle: Ws(n)
			}, i = e, a = r;
		}
		let s = Os(t);
		s !== null && (t.setPointerCapture(e.pointerId), this.#C = {
			pointerId: e.pointerId,
			map: t,
			frame: s,
			start: As(s, e),
			nodeId: i,
			origin: a,
			view: r,
			suppliedView: this.viewport,
			layout: this.layout,
			graph: this.graph,
			source: o
		}, this.#ye());
	}
	#ye = () => {
		this.#T = void 0;
		let e = this.#E;
		if (e !== null) {
			if (!this.#Oe(e) || !ks(e.frame, e.map)) {
				this.#je();
				return;
			}
		} else {
			let e = this.#C;
			if (e === null) return;
			if (!this.#_e(e) || !ks(e.frame, e.map)) {
				this.#Te();
				return;
			}
		}
		this.#T = this.ownerDocument.defaultView?.requestAnimationFrame(this.#ye);
	};
	#be(e, t) {
		if (!this.#_e(t) || !ks(t.frame, t.map)) return null;
		let { source: n } = t;
		if (n !== null && !this.#ze(t.map, (e) => e.contains(n.action) && e.contains(n.handle))) return null;
		let r = As(t.frame, e), i = t.nodeId === null ? 1 : t.view.scale;
		return {
			x: t.origin.x + (r.x - t.start.x) / i,
			y: t.origin.y + (r.y - t.start.y) / i
		};
	}
	#xe(e) {
		let t = this.#E;
		if (t?.pointerId === e.pointerId) {
			if (!this.#Oe(t) || !ks(t.frame, t.map)) {
				this.#je();
				return;
			}
			t.point = As(t.frame, e), t.edit = {
				...t.edit,
				destinationId: this.#ke(e)
			}, this.requestUpdate();
			return;
		}
		let n = this.#C;
		if (n?.pointerId !== e.pointerId) return;
		let r = this.#be(e, n);
		r === null ? this.#Te() : (this.#w = r, this.requestUpdate());
	}
	#Se(e) {
		let t = this.#E;
		if (t?.pointerId === e.pointerId) {
			this.#Ae(t, e);
			return;
		}
		let n = this.#C;
		if (n?.pointerId !== e.pointerId) return;
		let r = this.#be(e, n);
		this.#Te(), !(r === null || r.x === n.origin.x && r.y === n.origin.y) && (n.nodeId === null ? this.#me({
			...r,
			scale: n.view.scale
		}) : this.#he(n.nodeId, r));
	}
	#Ce(e) {
		this.#C?.pointerId === e.pointerId && this.#Te(), this.#E?.pointerId === e.pointerId && this.#je();
	}
	#we = (e) => {
		if (e.key !== "Escape") return;
		let t = this.shadowRoot?.activeElement, n = this.#D && !!t?.closest(".connection-editor, .connection-trigger");
		(this.#C !== null || this.#E !== null || n) && (e.preventDefault(), this.#Te(), this.#je(), n && this.#se());
	};
	#Te() {
		let e = this.#C;
		e !== null && (this.#C = null, this.#w = null, this.#Ee(e.map, e.pointerId));
	}
	#Ee(e, t) {
		this.#T !== void 0 && (this.ownerDocument.defaultView?.cancelAnimationFrame(this.#T), this.#T = void 0), this.requestUpdate(), e.hasPointerCapture(t) && e.releasePointerCapture(t);
	}
	#De(e, t, n) {
		if (this.mode !== "author") return;
		this.#Ve();
		let { nodeId: r, outcomeId: i } = t.dataset;
		if (!t.hasAttribute("data-ready") || r === void 0 || i === void 0) return;
		let a = Va(this.graph, r, i), o = Os(e);
		a !== null && o !== null && (n.preventDefault(), e.setPointerCapture(n.pointerId), this.#E = {
			pointerId: n.pointerId,
			map: e,
			handle: t,
			frame: o,
			edit: a,
			layout: this.layout,
			view: this.viewport,
			point: As(o, n)
		}, this.requestUpdate(), this.#ye());
	}
	#Oe(e) {
		return this.mode === "author" && this.viewport === e.view && this.layout === e.layout && e.handle.isConnected && e.handle.hasAttribute("data-ready") && Ha(this.graph, e.edit);
	}
	#ke(e) {
		let t = this.shadowRoot?.elementFromPoint(e.clientX, e.clientY), n = t?.closest("ocelle-workflow-node") ?? t?.closest("foreignObject")?.querySelector("ocelle-workflow-node"), r = this.#Me(n);
		return r?.face.inert === !1 && this.graph.nodes.some(({ id: e }) => e === r.node.nodeId) ? r.node.nodeId : null;
	}
	#Ae(e, t) {
		this.#Ve(), this.#je();
		let n = this.#Oe(e) && ks(e.frame, e.map), r = Ua({
			...e.edit,
			destinationId: n ? this.#ke(t) : null
		}, !1);
		r !== null && this.#le(r);
	}
	#je() {
		let e = this.#E;
		e !== null && (this.#E = null, this.#Ee(e.map, e.pointerId));
	}
	#Me(e) {
		if (!(e instanceof HTMLElement) || e.localName !== "ocelle-workflow-node" || e.getRootNode() !== this.renderRoot) return;
		let t = e, n = t.parentElement, r = t.shadowRoot?.querySelector("button"), i = n?.parentElement, a = i?.nextElementSibling;
		if (n !== null && r != null && i instanceof SVGForeignObjectElement && a instanceof SVGRectElement) return {
			node: t,
			face: n,
			object: i,
			button: r,
			focusBounds: a
		};
	}
	#Ne() {
		return [...this.renderRoot.querySelectorAll("ocelle-workflow-node")].flatMap((e) => this.#Me(e) ?? []);
	}
	#Pe() {
		return this.#Me(this.shadowRoot?.activeElement);
	}
	#Fe(e) {
		let t = e.composedPath();
		for (let e of t) {
			let n = this.#Me(e);
			if (n !== void 0 && t.includes(n.button)) return n;
		}
	}
	#Ie(e) {
		e !== void 0 && (this.#Le(e.face), e.button.focus(Ps));
	}
	#Le(e) {
		e.inert = !1, e.removeAttribute("aria-hidden");
	}
	#Re(e, t) {
		return this.#ze(t, (n) => {
			let r = this.#C?.source;
			r == null || n.contains(r.action) && n.contains(r.handle) || this.#Te();
			let i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set(), o = t.getScreenCTM(), s = /* @__PURE__ */ new Map();
			for (let e of [...t.querySelectorAll(".move-handle, .outcome-handle")].reverse()) {
				let { nodeId: t } = e.dataset;
				if (t === void 0) continue;
				let n = s.get(t);
				n === void 0 ? s.set(t, [e]) : n.push(e);
			}
			let c = e.filter(({ node: e }) => this.#e.positions.has(e.nodeId)).map(({ node: e, face: t, button: n }) => ({
				id: e.nodeId,
				outline: fs(n, o),
				card: t.getBoundingClientRect(),
				handles: s.get(e.nodeId) ?? []
			})), l = new Map(c.map(({ id: e, outline: t }) => [e, t])), u = this.#Y, d = u === void 0 ? [] : [u], f = (e) => d.some((t) => us(e, t));
			for (let { id: e, outline: t, card: r, handles: o } of c.reverse()) {
				let s = n.contains(t), c = !f(t);
				s && (i.add(e), c && a.add(e));
				let l = !s && c && n.hasCustomClip && ls(n.bounds, t) && !n.contours.some((e) => ss(e, t));
				for (let t of o) {
					let r = Ws(t), i = (a.has(e) || l) && n.contains(r) && !f(r);
					t.toggleAttribute("data-ready", a.has(e) && i), i && d.push(r);
				}
				d.push(r);
			}
			return {
				contained: i,
				eligible: a,
				bounds: l
			};
		}, { observe: !0 });
	}
	#ze(e, t, { candidate: n, observe: r = !1, legacy: i = !1 } = {}) {
		let a = cs(n ?? e, { includeSurfaceBounds: n === void 0 }), { bounds: o, contours: s, ellipses: c, hasConvexClip: l, hasCustomClip: u } = a;
		r && this.#qe(e, a.customClipInputs, a.customClipReferences);
		let d = l || s.length > 0 || !i && u, f, p, m = (t) => {
			if (!d) return !0;
			if (p !== void 0) return this.#Be(p, t);
			if (p = this.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "rect"), p.setAttribute("width", "100%"), p.setAttribute("height", "100%"), p.setAttribute("pointer-events", "all"), f = p, !(e instanceof SVGSVGElement)) {
				let e = this.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "svg");
				e.classList.add("clip-probe", "control-clip-probe"), e.append(p), f = e;
			}
			if (this.#x.add(f), e.append(f), f instanceof SVGSVGElement) {
				let e = _s(f);
				if (e === null) return !1;
				this.#Ue(p, Bs(t, 1), e);
			}
			return this.#Be(p, t);
		};
		try {
			return t({
				bounds: o,
				contours: s,
				ellipses: c,
				hasCustomClip: u,
				contains: (e) => ls(o, e) && !s.some((t) => ss(t, e)) && (i || a.containsCustomOutline(e)) && m(e)
			});
		} finally {
			f?.remove();
		}
	}
	#Be(e, { left: t, top: n, right: r, bottom: i }) {
		let a = this.shadowRoot;
		return [
			[t, n],
			[r, n],
			[t, i],
			[r, i]
		].every(([t, n]) => a?.elementFromPoint(t, n) === e);
	}
	#Ve() {
		if (!this.isConnected) return;
		let e = this.#K;
		if (e === null) return;
		let { clientWidth: t, clientHeight: n } = e;
		(this.#r.width !== t || this.#r.height !== n) && (this.#r = {
			width: t,
			height: n
		}, this.requestUpdate());
		let r = this.#M.cssRules[0].style, i = getComputedStyle(e).blockSize;
		r.setProperty("--canvas-panel-block-limit", `min(${i}, var(--canvas-editor-block-limit, ${i}))`);
		let a = e.querySelector(".paint-units");
		if (a !== null) {
			let e = getComputedStyle(a), t = Number.parseFloat(e.width) || 0, n = Number.parseFloat(e.height) || 0;
			(t !== this.#n.gridPitch || n !== this.#n.arrowSize) && (this.#n = {
				gridPitch: t,
				arrowSize: n
			}, this.requestUpdate());
		}
		let o = this.#Ne();
		this.#Ye(e, o);
		let s = this.#Pe(), c = this.#f;
		this.#f = null;
		let { contained: l, eligible: u, bounds: d } = this.#Re(o, e), f = _s(e), p = c !== null && this.#We(), m = s?.node.nodeId ?? (p ? c.id : null), h = m !== null && u.has(m) ? m : Ga(this.#Q, u, this.selectedNodeId);
		for (let { face: e, node: t, button: n, focusBounds: r } of o) {
			let i = t.nodeId === h ? 0 : -1;
			t.selectionTabIndex = i, n.tabIndex = i, u.has(t.nodeId) ? this.#Le(e) : e.inert = !0;
			let a = d.get(t.nodeId);
			if (a !== void 0 && f !== null && this.#Ue(r, a, f), !this.#e.positions.has(t.nodeId)) continue;
			let o = this.#t.get(t.nodeId);
			(o?.width !== e.offsetWidth || o.height !== e.offsetHeight) && (this.#t.set(t.nodeId, {
				width: e.offsetWidth,
				height: e.offsetHeight
			}), this.requestUpdate());
		}
		if (m !== null && (s === void 0 || !u.has(m))) {
			let e = qa(c?.order ?? this.#Q, u, m), t = o.find(({ node: t }) => t.nodeId === e);
			t === void 0 ? this.#Ze(this.#q) : t.node.focus(Ps);
		}
		for (let { face: e } of o) e.inert && !e.hasAttribute("aria-hidden") && e.setAttribute("aria-hidden", "true");
		this.#He(o, u), this.#dt(o, l, u), this.#de(e);
	}
	#He(e, t) {
		let n = this.#j;
		this.#j = null, n !== null && this.#Ge(n.previous, () => {
			let { sourceId: r, initiator: i } = n;
			if (i !== null && this.#Xe(i)) {
				i.focus(Ps);
				return;
			}
			let a = r === null || t.has(r) ? r : qa(n.order, t, r), o = e.find(({ node: e }) => e.nodeId === a);
			o === void 0 ? this.#Ze(this.#q) : o.node.focus(Ps);
		});
	}
	#Ue(e, t, n) {
		let r = new DOMPoint(t.left, t.top).matrixTransform(n), i = new DOMPoint(t.right, t.bottom).matrixTransform(n), a = {
			x: r.x,
			y: r.y,
			width: i.x - r.x,
			height: i.y - r.y
		};
		for (let [t, n] of Object.entries(a)) {
			let r = String(n);
			Number.isFinite(n) && e.getAttribute(t) !== r && e.setAttribute(t, r);
		}
	}
	#We() {
		return !this.ownerDocument.activeElement?.matches(":focus");
	}
	#Ge(e, t) {
		(this.shadowRoot?.activeElement === e || this.#We()) && t();
	}
	#Ke() {
		let e = this.#b;
		e.queued || (e.queued = !0, queueMicrotask(() => {
			e === this.#b && (e.queued = !1, this.#Ve());
		}));
	}
	#qe(e, t, n) {
		let r = this.#b, i = new Set(t), a = /* @__PURE__ */ new Map();
		for (let t of [e, ...this.#h]) {
			let e = t.getRootNode();
			(e instanceof Document || e instanceof ShadowRoot) && !a.has(e) && a.set(e, /* @__PURE__ */ new Set());
		}
		for (let { root: e, id: t } of n) {
			let n = a.get(e);
			n === void 0 ? a.set(e, /* @__PURE__ */ new Set([t])) : n.add(t);
		}
		if (!(i.size === r.inputs.size && [...i].every((e) => r.inputs.has(e)) && a.size === r.references.size && [...a].every(([e, t]) => {
			let n = r.references.get(e);
			return n?.size === t.size && [...t].every((e) => n.has(e));
		}))) {
			this.#y.disconnect(), r.inputs = i, r.references.clear();
			for (let e of i) this.#y.observe(e, {
				attributes: !0,
				childList: e instanceof SVGClipPathElement
			});
			for (let [e, t] of a) {
				let n = new Map([...t].map((t) => [t, [...e.querySelectorAll(`#${CSS.escape(t)}`)]]));
				r.references.set(e, n), this.#y.observe(e, t.size > 0 ? {
					subtree: !0,
					childList: !0,
					attributes: !0,
					attributeFilter: ["id"]
				} : {
					subtree: !0,
					childList: !0
				});
			}
		}
	}
	#Je(e) {
		let t = this.#b, n = /* @__PURE__ */ new Set();
		for (let { target: r, type: i, addedNodes: a, removedNodes: o } of e) {
			if (i === "childList") {
				let e = [...a, ...o].filter((e) => e instanceof Element && !this.#x.has(e));
				if (e.length === 0) continue;
				e.some((e) => e instanceof SVGClipPathElement || e.querySelector("clipPath[id]") !== null) && this.#Ke();
			}
			r instanceof Element && t.inputs.has(r) && this.#Ke();
			let e = r.getRootNode();
			(e instanceof Document || e instanceof ShadowRoot) && n.add(e);
		}
		for (let e of n) for (let [n, r] of t.references.get(e) ?? []) {
			let i = [...e.querySelectorAll(`#${CSS.escape(n)}`)];
			i.length === r.length && i.every((e, t) => e === r[t]) || (t.references.get(e)?.set(n, i), this.#Ke());
		}
	}
	#Ye(e, t) {
		let n = this.#S?.signal;
		if (n === void 0) return;
		let r = new Set($o(e));
		this.#p.has(e) || this.#v.disconnect();
		for (let e of this.#h) r.has(e) || (this.#v.disconnect(), e.removeEventListener("scroll", this.#m));
		this.#v.observe(e, { attributes: !0 });
		for (let e of r) this.#v.observe(e, { attributes: !0 }), this.#h.has(e) || e.addEventListener("scroll", this.#m, { signal: n });
		this.#h = r;
		let i = /* @__PURE__ */ new Set([e, ...r]);
		for (let e of this.#q?.querySelectorAll("select, button") ?? []) i.add(e);
		let a = this.#J;
		a !== null && i.add(a);
		let o = this.#X;
		o !== null && i.add(o);
		for (let { face: e, button: n, focusBounds: r } of t) i.add(e), i.add(n), i.add(r);
		for (let e of this.#p) i.has(e) || (this.#g.unobserve(e), this.#_.unobserve(e));
		for (let e of i) this.#p.has(e) || (this.#g.observe(e), this.#_.observe(e));
		this.#p = i;
	}
	#Xe(e) {
		if (e.matches(":disabled") || !e.checkVisibility({
			visibilityProperty: !0,
			opacityProperty: !0,
			contentVisibilityAuto: !0
		})) return !1;
		let t = ps(e), n = e.closest(".command-panel, .zoom-dock, .relationship, .navigator");
		return t !== void 0 && n !== null && this.#ze(n, (e) => e.contains(t), { candidate: e });
	}
	#Ze(e, t = ":scope > label select, :scope > button") {
		if (e === null) return;
		let n = [...e.querySelectorAll(t)].find((e) => this.#Xe(e));
		n === void 0 ? this.shadowRoot?.activeElement instanceof HTMLElement && this.shadowRoot.activeElement.blur() : n.focus(Ps);
	}
	#Qe = (e) => {
		let t = this.#Fe(e);
		t !== void 0 && (this.#Ve(), t.face.inert && (e.preventDefault(), e.stopImmediatePropagation(), this.ownerDocument.defaultView?.requestAnimationFrame(this.#m)));
	};
	#$e = (e) => {
		this.#Fe(e) !== void 0 && this.#Ve();
	};
	#et = (e) => {
		this.#Fe(e) !== void 0 && queueMicrotask(this.#m);
	};
	#tt = (e) => {
		e.composedPath().includes(this) || (e.type === "focusin" ? this.#$e(e) : this.#et(e));
	};
	#nt = (e) => {
		let t = this.#Fe(e);
		if (t === void 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !Ns.has(e.key)) return;
		let n = this.#K;
		if (n === null) return;
		let r = this.#Ne(), { eligible: i } = this.#Re(r, n), a = Ka(this.#Q, i, t.node.nodeId, e.key);
		e.preventDefault(), this.#Ie(r.find(({ node: e }) => e.nodeId === a));
	};
	#rt(e) {
		e.currentTarget instanceof HTMLSelectElement && (this.#a = e.currentTarget.value, this.requestUpdate());
	}
	#it() {
		this.#s += 1, this.#c = null;
	}
	#at(e, t) {
		return Va(this.graph, e, t)?.currentDestinationId ?? null;
	}
	#ot(e) {
		if (!(e instanceof HTMLButtonElement)) return;
		let { followSource: t, followOutcome: n } = e.dataset;
		if (t === void 0 || n === void 0) return;
		let r = this.#at(t, n);
		r !== null && this.#e.positions.has(r) || this.#Ze(this.renderRoot.querySelector(".navigator"));
	}
	#st(e, t) {
		let n = this.#e.positions.get(e);
		return n !== void 0 && (t === null ? this.graph.nodes.some(({ id: t }) => t === e) : this.#at(t.source.id, t.outcome.id) === e) && this.layout.some(({ nodeId: t, x: r, y: i }) => t === e && r === n.x && i === n.y);
	}
	#ct(e, t = this.#a, n = null) {
		let r = e.currentTarget;
		if (!(r instanceof HTMLButtonElement)) return;
		let i = this.#K;
		if (t === null || i === null || !this.#st(t, n)) return;
		let a = this.#Ne().find(({ node: e }) => e.nodeId === t)?.button;
		if (a === void 0) return;
		let o = this.#o, s = this.#Xe(r);
		if (s ? r.focus(Ps) : this.shadowRoot?.activeElement === r && this.#Ze(this.#q), o !== this.#o) return;
		let c = s && this.shadowRoot?.activeElement === r ? r : null;
		if (c === null && (e.isTrusted || n !== null)) return;
		let l = {
			nodeId: t,
			generation: ++this.#o,
			focusEpoch: this.#s,
			action: a,
			initiator: c,
			relationship: n
		};
		this.#c = l, this.#ut(l, i);
	}
	#lt(e) {
		let t = this.shadowRoot?.activeElement === e;
		return t && this.#Xe(e) ? !0 : (this.#c = null, t && this.#Ze(this.#q), !1);
	}
	#ut(e, t) {
		let { nodeId: n, relationship: r, initiator: i, action: a } = e;
		if (this.#c !== e || i !== null && !this.#lt(i)) return;
		if (!this.#st(n, r)) {
			this.#c = null, i !== null && this.#Ze(i.closest(".navigator"), "select");
			return;
		}
		if (this.#l !== this.viewport) {
			this.updateComplete.then(() => {
				this.#ut(e, t);
			});
			return;
		}
		let o = this.#Ne();
		if (!o.some(({ button: e }) => e === a)) {
			this.#c = null;
			return;
		}
		let { contained: s, eligible: c, bounds: l } = this.#Re(o, t);
		if (s.has(n)) {
			this.#dt(o, s, c);
			return;
		}
		let u = [...l].flatMap(([e, t]) => c.has(e) ? [t] : []), d = this.#ze(t, (e) => Ds(ms(this.viewport), t, a, e, u), { legacy: !0 });
		d === null ? this.#c = null : this.#me(d);
	}
	#dt(e, t, n) {
		let r = this.#c;
		if (r === null) return;
		let { initiator: i, nodeId: a, relationship: o } = r;
		if (i === null || !this.#lt(i) || this.#l !== this.viewport) return;
		let s = e.find(({ button: e, node: t }) => e === r.action && t.nodeId === a);
		s === void 0 || !this.#st(a, o) ? this.#c = null : Ja(r, n, this.#o, this.#s) === null ? t.has(a) && this.#i !== a && (this.#i = a, this.requestUpdate()) : (this.#c = null, this.#Ie(s));
	}
}), P("ocelle-step-indicator", class extends j {
	static properties = { steps: { attribute: !1 } };
	static styles = o`
    :host {
      display: block;
      container-type: inline-size;
      min-inline-size: 0;
      color: var(--ocelle-color-ink);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
    }

    :host([hidden]) {
      display: none;
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: var(--ocelle-space-3);
      margin: 0;
      padding: var(--ocelle-space-1);
      list-style: none;
    }

    li {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: var(--ocelle-space-2);
      min-inline-size: 0;
      max-inline-size: 100%;
    }

    .label {
      margin-block-start: calc((var(--ocelle-size-step) - 1lh) / 2);
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }

    .marker {
      box-sizing: border-box;
      display: grid;
      flex: none;
      place-items: center;
      min-inline-size: var(--ocelle-size-step);
      block-size: var(--ocelle-size-step);
      padding-inline: var(--ocelle-space-1);
      border: var(--ocelle-ring-step) solid var(--ocelle-color-ink-muted);
      border-radius: 50%;
      color: var(--ocelle-color-ink-muted);
      font-size: var(--ocelle-font-size-xs);
      font-weight: var(--ocelle-font-weight-medium);
      font-variant-numeric: var(--ocelle-figures);
      line-height: var(--ocelle-line-height-tight);
    }

    li[aria-current="step"] .marker {
      background: var(--ocelle-color-accent);
      color: var(--ocelle-color-on-accent);
      border-color: var(--ocelle-color-accent-strong);
      outline: var(--ocelle-border-width) solid var(--ocelle-color-accent-strong);
      outline-offset: var(--ocelle-border-width);
    }

    .check {
      inline-size: var(--ocelle-space-3);
      block-size: var(--ocelle-space-3);
      stroke: currentColor;
      stroke-width: var(--ocelle-ring-step);
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .completion {
      position: absolute;
      inline-size: var(--ocelle-size-visually-hidden);
      block-size: var(--ocelle-size-visually-hidden);
      overflow: hidden;
      opacity: 0;
      white-space: nowrap;
    }

    @container (inline-size <= 30rem) {
      li:not([aria-current]) .label {
        position: absolute;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        opacity: 0;
        white-space: nowrap;
      }
    }

    @media (forced-colors: active) {
      .marker {
        color: CanvasText;
        border-color: CanvasText;
      }

      li[aria-current="step"] .marker {
        background: Canvas;
        color: CanvasText;
        border-color: CanvasText;
        outline-color: CanvasText;
      }
    }
  `;
	constructor() {
		super(), this.steps = [];
	}
	render() {
		if (this.steps.length === 0) return A;
		let e = this.steps.findIndex(({ state: e }) => e === "current");
		return D`
      <ol role="list">
        ${this.steps.map(({ label: t, state: n }, r) => {
			let i = n === "completed";
			return D`
            <li role="listitem" aria-current=${B(r === e ? "step" : void 0)}>
              <span class="marker" aria-hidden="true">${i ? D`<svg class="check" viewBox="0 0 12 12" fill="none" focusable="false"><path d="M2 6l3 3 5-6"></path></svg>` : r + 1}</span>
              <span class="label">${t}</span>
              ${i ? D`<span class="completion">Completed</span>` : A}
            </li>
          `;
		})}
      </ol>
    `;
	}
});
