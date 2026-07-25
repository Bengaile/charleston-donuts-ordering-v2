(() => {
  const data = window.DC_ORDERING_V2;
  const state = { category: 'all', search: '', cart: [] };
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
  const categoryMap = Object.fromEntries(data.categories.map(c => [c.id,c]));
  const itemsById = Object.fromEntries(data.items.map(i => [i.id,i]));
  const resolveOptions = group => group.optionsSource === 'donutFlavors' ? data.donutFlavors : (group.options || []);
  const optionName = option => typeof option === 'string' ? option : option.name;
  const optionPrice = option => typeof option === 'object' && Number.isFinite(option.price) ? option.price : null;

  function renderChips(){
    const container = $('#category-chips');
    const all = [{id:'all',name:'All'},...data.categories];
    container.innerHTML = all.map(c => `<button class="category-chip ${state.category===c.id?'active':''}" data-category="${c.id}">${c.name}</button>`).join('');
    $$('[data-category]',container).forEach(btn => btn.addEventListener('click',()=>{state.category=btn.dataset.category;renderChips();renderMenu();}));
  }

  function filteredItems(categoryId){
    return data.items.filter(item => {
      const categoryMatch = categoryId === item.category;
      const text = `${item.name} ${item.description||''}`.toLowerCase();
      return categoryMatch && text.includes(state.search.toLowerCase());
    });
  }

  function renderMenu(){
    const container = $('#menu-sections');
    container.innerHTML='';
    let shown=0;
    data.categories.forEach(category => {
      if(state.category!=='all' && state.category!==category.id) return;
      const items=filteredItems(category.id);
      if(!items.length) return;
      shown += items.length;
      const section=document.createElement('section');
      section.className='menu-category';
      section.innerHTML=`<div class="category-heading"><div><p class="eyebrow">${category.name}</p><h2>${category.name}</h2></div><p>${category.tagline}</p></div><div class="product-grid">${items.map(productCard).join('')}</div>`;
      container.appendChild(section);
    });
    $('#no-results').hidden = shown>0;
    $$('[data-open-item]',container).forEach(btn=>btn.addEventListener('click',()=>openItem(btn.dataset.openItem)));
  }

  function productCard(item){
    const configurable = item.builder || (item.modifierGroups && item.modifierGroups.length);
    return `<article class="product-card"><img class="product-image" src="${item.image}" alt="${item.name}" onerror="this.src='assets/images/feature-donuts-placeholder.jpg'"><div class="product-card-body">${item.badge?`<span class="product-badge">${item.badge}</span>`:''}<h3>${item.name}</h3>${item.description?`<p>${item.description}</p>`:''}<div class="product-meta"><span class="product-price">${item.priceLabel?item.priceLabel+' ':''}${money(item.price)}</span></div><button class="btn ${configurable?'btn-primary':'btn-secondary'} btn-block" data-open-item="${item.id}">${configurable?'Choose Options':'Add to Cart'}</button></div></article>`;
  }

  function openItem(id){
    const item=itemsById[id];
    if(!item) return;
    if(!item.builder && !(item.modifierGroups||[]).length){ addToCart(item,{},1); return; }
    const modal=$('#product-modal');
    const content=$('#modal-content');
    content.innerHTML=`<div class="modal-product-head"><img src="${item.image}" alt="${item.name}"><div><p class="eyebrow">${categoryMap[item.category].name}</p><h2 id="modal-title">${item.name}</h2><p>${item.description||''}</p><strong>${item.priceLabel?item.priceLabel+' ':''}${money(item.price)}</strong></div></div><div id="modifier-area"></div>`;
    if(item.builder?.type==='quantity') renderQuantityBuilder(item);
    else renderModifierGroups(item);
    modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
  }

  function renderQuantityBuilder(item){
    const area=$('#modifier-area');
    const counts=Object.fromEntries(data.donutFlavors.map(f=>[f,0]));
    area.innerHTML=`<div class="modifier-group"><h3>Choose exactly ${item.builder.requiredTotal} donuts <span class="required">Required</span></h3><div class="choice-list">${data.donutFlavors.map((f,i)=>`<div class="choice-row"><span>${f}</span><div class="quantity-control"><button type="button" data-minus="${i}" aria-label="Remove ${f}">−</button><strong data-count="${i}">0</strong><button type="button" data-plus="${i}" aria-label="Add ${f}">+</button></div></div>`).join('')}</div></div><div class="validation-message" id="builder-validation"></div><div class="builder-progress"><strong id="builder-progress">0 of ${item.builder.requiredTotal} selected</strong><button class="btn btn-primary" id="builder-add" disabled>Add Box to Cart</button></div>`;
    const total=()=>Object.values(counts).reduce((a,b)=>a+b,0);
    const update=()=>{
      data.donutFlavors.forEach((f,i)=>$(`[data-count="${i}"]`,area).textContent=counts[f]);
      const n=total(), complete=n===item.builder.requiredTotal;
      const p=$('#builder-progress',area); p.textContent=`${n} of ${item.builder.requiredTotal} selected`;p.classList.toggle('complete',complete);
      $('#builder-add',area).disabled=!complete;
      $('#builder-validation',area).textContent=n>item.builder.requiredTotal?`Remove ${n-item.builder.requiredTotal} selection(s).`:'';
    };
    $$('[data-plus]',area).forEach(btn=>btn.addEventListener('click',()=>{const f=data.donutFlavors[+btn.dataset.plus];if(total()<item.builder.requiredTotal)counts[f]++;update();}));
    $$('[data-minus]',area).forEach(btn=>btn.addEventListener('click',()=>{const f=data.donutFlavors[+btn.dataset.minus];counts[f]=Math.max(0,counts[f]-1);update();}));
    $('#builder-add',area).addEventListener('click',()=>{const selections=Object.entries(counts).filter(([,n])=>n).map(([name,quantity])=>({name,quantity}));addToCart(item,{builder:selections},1);closeProduct();});
  }

  function renderModifierGroups(item){
    const area=$('#modifier-area');
    area.innerHTML=(item.modifierGroups||[]).map((group,index)=>{
      const options=resolveOptions(group);
      return `<div class="modifier-group"><h3>${group.name} ${group.required?'<span class="required">Required</span>':''}</h3><select class="select-control" data-group-index="${index}"><option value="">Select one</option>${options.map((o,i)=>`<option value="${i}">${optionName(o)}${optionPrice(o)!==null?' — '+money(optionPrice(o)):''}</option>`).join('')}</select>${group.pendingVerification?'<p class="pending-note">Choice list is loaded for development and remains marked for verification against Grubhub.</p>':''}</div>`;
    }).join('')+`<div class="validation-message" id="modifier-validation"></div><button class="btn btn-primary btn-block" id="modifier-add">Add to Cart</button>`;
    $('#modifier-add',area).addEventListener('click',()=>{
      const selections={groups:[]}; let valid=true; let effectivePrice=item.price;
      (item.modifierGroups||[]).forEach((group,index)=>{
        const select=$(`[data-group-index="${index}"]`,area); const raw=select.value;
        if(group.required && raw==='') valid=false;
        if(raw!=='') { const option=resolveOptions(group)[+raw]; selections.groups.push({group:group.name,choice:optionName(option)}); const p=optionPrice(option); if(p!==null) effectivePrice=p; }
      });
      if(!valid){$('#modifier-validation',area).textContent='Please complete every required selection.';return;}
      addToCart({...item,price:effectivePrice},selections,1);closeProduct();
    });
  }

  function addToCart(item,selections,quantity){state.cart.push({key:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,itemId:item.id,name:item.name,unitPrice:item.price,quantity,selections});renderCart();}
  function removeCart(key){state.cart=state.cart.filter(line=>line.key!==key);renderCart();}
  function selectionSummary(line){
    if(line.selections.builder) return line.selections.builder.map(x=>`${x.quantity} × ${x.name}`);
    if(line.selections.groups) return line.selections.groups.map(x=>`${x.group}: ${x.choice}`);
    return [];
  }
  function renderCart(){
    const container=$('#cart-items'); const count=state.cart.reduce((s,l)=>s+l.quantity,0); const subtotal=state.cart.reduce((s,l)=>s+l.unitPrice*l.quantity,0); const tax=subtotal*data.taxRate;
    $('#cart-count').textContent=count;$('#nav-cart-count').textContent=count;$('#cart-subtotal').textContent=money(subtotal);$('#cart-tax').textContent=money(tax);$('#cart-total').textContent=money(subtotal+tax);$('#cart-empty').hidden=state.cart.length>0;$('#review-order').disabled=!state.cart.length;
    container.innerHTML=state.cart.map(line=>`<div class="cart-item"><div class="cart-item-head"><h4>${line.quantity} × ${line.name}</h4><strong>${money(line.unitPrice*line.quantity)}</strong></div>${selectionSummary(line).length?`<ul>${selectionSummary(line).map(s=>`<li>${s}</li>`).join('')}</ul>`:''}<div class="cart-item-actions"><span>${money(line.unitPrice)} each</span><button data-remove="${line.key}">Remove</button></div></div>`).join('');
    $$('[data-remove]',container).forEach(btn=>btn.addEventListener('click',()=>removeCart(btn.dataset.remove)));
  }
  function closeProduct(){const modal=$('#product-modal');modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.style.overflow='';}
  function openReview(){
    const subtotal=state.cart.reduce((s,l)=>s+l.unitPrice*l.quantity,0), tax=subtotal*data.taxRate;
    $('#review-summary').innerHTML=state.cart.map(line=>`<div class="review-line"><strong><span>${line.quantity} × ${line.name}</span><span>${money(line.unitPrice*line.quantity)}</span></strong>${selectionSummary(line).length?`<p>${selectionSummary(line).join(' · ')}</p>`:''}</div>`).join('')+`<div class="review-line"><strong><span>Estimated total</span><span>${money(subtotal+tax)}</span></strong></div>`;
    const modal=$('#review-modal');modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
  }
  function closeReview(){const modal=$('#review-modal');modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.style.overflow='';}

  $('#menu-search').addEventListener('input',e=>{state.search=e.target.value.trim();renderMenu();});
  $$('[data-close-modal]').forEach(el=>el.addEventListener('click',closeProduct));
  $$('[data-close-review]').forEach(el=>el.addEventListener('click',closeReview));
  $('#review-order').addEventListener('click',openReview);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeProduct();closeReview();}});
  renderChips();renderMenu();renderCart();
})();
