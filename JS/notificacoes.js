(function () {
    'use strict';

    const PANEL_ID = 'fintrackNotificationsPanel';
    const STYLE_ID = 'fintrackNotificationsStyle';
    const DAYS_AHEAD = 7;
    let initPromise = null;
    let authListenerBound = false;

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>'"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#039;', '"':'&quot;' }[c]));
    }

    function money(value) {
        try {
            if (window.FinTrackPreferences?.formatMoney) return window.FinTrackPreferences.formatMoney(value);
        } catch (_) {}
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0);
    }

    function dateLabel(value) {
        if (!value) return '';
        const d = new Date(String(value).length <= 10 ? `${value}T12:00:00` : value);
        return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('pt-BR');
    }

    async function getUser() {
        try {
            const { data, error } = await db.auth.getUser();
            if (error) return null;
            return data?.user || null;
        } catch (_) {
            return null;
        }
    }

    function ensureStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .fintrack-notification-wrap{position:relative;display:flex;align-items:center}
            .fintrack-notification-button{position:relative;border:1px solid var(--border,rgba(148,163,184,.16));background:var(--card,#111827);color:var(--text-secondary,#94a3b8);cursor:pointer;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:17px;transition:.18s ease;box-shadow:0 4px 14px rgba(0,0,0,.08)}
            .fintrack-notification-button:hover{background:var(--card-hover,#1f2937);color:var(--green,#00d26a);transform:translateY(-1px)}
            .fintrack-notification-button:focus-visible{outline:2px solid var(--green,#00d26a);outline-offset:2px}
            .fintrack-notification-badge{position:absolute;right:-3px;top:-3px;min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#ef4444;color:#fff;border:2px solid var(--background,#0b1220);font:800 10px/15px Arial;text-align:center;display:none;box-sizing:border-box}
            .fintrack-notification-panel{position:fixed;z-index:99999;top:78px;right:24px;width:min(420px,calc(100vw - 28px));max-height:min(650px,calc(100vh - 100px));overflow:hidden;background:var(--card,#111827);color:var(--text,#f8fafc);border:1px solid var(--border,rgba(148,163,184,.16));border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.28);display:none}
            .fintrack-notification-panel.open{display:flex;flex-direction:column;animation:fintrackNotifIn .16s ease-out}
            @keyframes fintrackNotifIn{from{opacity:0;transform:translateY(-6px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
            .fintrack-notification-head{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:17px 18px 14px;border-bottom:1px solid var(--border,rgba(148,163,184,.12))}
            .fintrack-notification-title{display:flex;align-items:center;gap:11px}.fintrack-notification-title-icon{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:rgba(0,210,106,.11);color:var(--green,#00d26a);font-size:14px}.fintrack-notification-title strong{display:block;font-size:15px;line-height:1.2}.fintrack-notification-title span{display:block;margin-top:3px;font-size:11px;color:var(--text-muted,#94a3b8)}
            .fintrack-notification-actions button{border:0;background:transparent;color:var(--text-secondary,#94a3b8);cursor:pointer;font-size:11px;padding:7px 8px;border-radius:8px}.fintrack-notification-actions button:hover{background:var(--card-hover,#1f2937);color:var(--text,#fff)}
            .fintrack-notification-list{overflow:auto;max-height:570px}.fintrack-notification-item{position:relative;padding:14px 17px 14px 18px;border-bottom:1px solid var(--border,rgba(148,163,184,.09));cursor:pointer;display:grid;grid-template-columns:36px 1fr 22px;gap:11px;align-items:start;transition:background .15s ease}.fintrack-notification-item:last-child{border-bottom:0}.fintrack-notification-item.unread{background:rgba(0,210,106,.055)}.fintrack-notification-item:hover{background:var(--card-hover,rgba(148,163,184,.08))}
            .fintrack-notification-icon{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:rgba(148,163,184,.10);color:var(--text-secondary,#94a3b8);font-size:13px}.fintrack-notification-item.unread .fintrack-notification-icon{background:rgba(0,210,106,.12);color:var(--green,#00d26a)}
            .fintrack-notification-content strong{display:block;font-size:12.5px;margin:1px 0 4px;color:var(--text,#fff)}.fintrack-notification-content p{margin:0;font-size:11.5px;line-height:1.5;color:var(--text-secondary,#94a3b8)}.fintrack-notification-content small{display:block;margin-top:7px;font-size:10px;color:var(--text-muted,#64748b)}
            .fintrack-notification-delete{border:0;background:transparent;color:var(--text-muted,#64748b);cursor:pointer;font-size:15px;line-height:1;padding:4px;border-radius:7px}.fintrack-notification-delete:hover{background:rgba(239,68,68,.10);color:#ef4444}
            .fintrack-notification-empty{padding:46px 22px;text-align:center;color:var(--text-secondary,#94a3b8);font-size:12px}.fintrack-notification-empty i{display:block;font-size:28px;margin-bottom:10px;color:var(--text-muted,#64748b)}
            @media(max-width:700px){.fintrack-notification-panel{right:14px;top:70px;width:calc(100vw - 28px);border-radius:17px}.fintrack-notification-head{padding:14px}.fintrack-notification-item{padding:13px 14px}}
        `;
        document.head.appendChild(style);
    }

    function findBell() {
        const existing = document.querySelector('.notification-button, .notification');
        if (existing) return existing;
        const area = document.querySelector('.user-area');
        if (!area) return null;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'notification-button';
        button.setAttribute('aria-label', 'Notificações');
        button.innerHTML = '<i class="fa-regular fa-bell"></i>';
        area.insertBefore(button, area.firstChild);
        return button;
    }

    function setupBell() {
        const bell = findBell();
        if (!bell) return null;
        if (bell.dataset.fintrackNotificationBound === 'true') return bell;
        bell.dataset.fintrackNotificationBound = 'true';
        bell.classList.add('fintrack-notification-button');
        let wrap = bell.parentElement;
        if (!wrap || !wrap.classList.contains('fintrack-notification-wrap')) {
            wrap = document.createElement('div');
            wrap.className = 'fintrack-notification-wrap';
            bell.parentNode.insertBefore(wrap, bell);
            wrap.appendChild(bell);
        }
        let badge = wrap.querySelector('.fintrack-notification-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'fintrack-notification-badge';
            badge.setAttribute('aria-hidden', 'true');
            wrap.appendChild(badge);
        }
        bell.addEventListener('click', async e => {
            e.stopPropagation();
            await openPanel();
        });
        return bell;
    }

    function iconForType(tipo) {
        const map = { budget:'fa-chart-pie', conta:'fa-calendar-check', agendamento:'fa-clock', meta:'fa-bullseye', dividendo:'fa-coins', sistema:'fa-circle-info' };
        return map[tipo] || 'fa-bell';
    }

    function ensurePanel() {
        let panel = document.getElementById(PANEL_ID);
        if (panel) return panel;
        panel = document.createElement('div');
        panel.id = PANEL_ID;
        panel.className = 'fintrack-notification-panel';
        panel.innerHTML = `
            <div class="fintrack-notification-head">
                <div class="fintrack-notification-title">
                    <div class="fintrack-notification-title-icon"><i class="fa-regular fa-bell"></i></div>
                    <div><strong>Notificações</strong><span data-notification-summary>Seus avisos recentes</span></div>
                </div>
                <div class="fintrack-notification-actions"><button type="button" data-action="read-all">Marcar todas como lidas</button></div>
            </div>
            <div class="fintrack-notification-list" data-notification-list><div class="fintrack-notification-empty"><i class="fa-regular fa-bell-slash"></i>Carregando...</div></div>`;
        document.body.appendChild(panel);
        panel.addEventListener('click', async e => {
            const item = e.target.closest('[data-notification-id]');
            if (item && !e.target.closest('[data-delete-notification]')) {
                await markRead(item.dataset.notificationId);
                await refreshPanel();
                return;
            }
            const del = e.target.closest('[data-delete-notification]');
            if (del) {
                e.stopPropagation();
                await deleteNotification(del.dataset.deleteNotification);
                await refreshPanel();
                return;
            }
            if (e.target.closest('[data-action="read-all"]')) {
                await markAllRead();
                await refreshPanel();
            }
        });
        return panel;
    }

    async function fetchNotifications() {
        const user = await getUser();
        if (!user) return [];
        const { data, error } = await db.from('notificacoes')
            .select('*')
            .eq('user_id', user.id)
            .eq('excluida', false)
            .order('created_at', { ascending: false })
            .limit(50);
        if (error) {
            console.error('FinTrack notificações - leitura:', error);
            return [];
        }
        return data || [];
    }

    async function updateBadge() {
        const user = await getUser();
        const badges = document.querySelectorAll('.fintrack-notification-badge');
        if (!user) {
            badges.forEach(b => b.style.display = 'none');
            return;
        }
        const { count, error } = await db.from('notificacoes')
            .select('id', { count:'exact', head:true })
            .eq('user_id', user.id)
            .eq('lida', false)
            .eq('excluida', false);
        if (error) console.error('FinTrack notificações - contador:', error);
        const n = error ? 0 : (count || 0);
        badges.forEach(b => {
            b.textContent = n > 99 ? '99+' : String(n);
            b.style.display = n ? 'block' : 'none';
        });
    }

    async function refreshPanel(markVisibleAsRead = false) {
        const panel = ensurePanel();
        const list = panel.querySelector('[data-notification-list]');
        const summary = panel.querySelector('[data-notification-summary]');
        let rows = await fetchNotifications();
        if (!rows.length) {
            list.innerHTML = '<div class="fintrack-notification-empty"><i class="fa-regular fa-bell-slash"></i>Você não tem notificações.</div>';
            if (summary) summary.textContent = 'Tudo certo por aqui';
            await updateBadge();
            return;
        }
        const unread = rows.filter(n => !n.lida).length;
        if (summary) summary.textContent = unread ? `${unread} ${unread === 1 ? 'nova notificação' : 'novas notificações'}` : 'Tudo lido';
        list.innerHTML = rows.map(n => `
            <div class="fintrack-notification-item ${n.lida ? '' : 'unread'}" data-notification-id="${escapeHtml(n.id)}">
                <div class="fintrack-notification-icon"><i class="fa-solid ${iconForType(n.tipo)}"></i></div>
                <div class="fintrack-notification-content"><strong>${escapeHtml(n.titulo)}</strong><p>${escapeHtml(n.mensagem)}</p><small>${dateLabel(n.created_at)}</small></div>
                <button class="fintrack-notification-delete" type="button" title="Excluir" aria-label="Excluir notificação" data-delete-notification="${escapeHtml(n.id)}"><i class="fa-solid fa-xmark"></i></button>
            </div>`).join('');

        if (markVisibleAsRead && unread) {
            await markAllRead();
            list.querySelectorAll('.fintrack-notification-item.unread').forEach(el => el.classList.remove('unread'));
            if (summary) summary.textContent = 'Tudo lido';
        }
        await updateBadge();
    }

    async function openPanel() {
        const panel = ensurePanel();
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) await refreshPanel(true);
    }

    async function markRead(id) {
        const { error } = await db.from('notificacoes').update({ lida:true, lida_em:new Date().toISOString() }).eq('id', id);
        if (error) console.error('FinTrack notificações - marcar lida:', error);
    }

    async function markAllRead() {
        const user = await getUser();
        if (!user) return;
        const { error } = await db.from('notificacoes').update({ lida:true, lida_em:new Date().toISOString() })
            .eq('user_id', user.id).eq('lida', false).eq('excluida', false);
        if (error) console.error('FinTrack notificações - marcar todas:', error);
    }

    async function deleteNotification(id) {
        const { error } = await db.from('notificacoes').update({ excluida:true, lida:true, lida_em:new Date().toISOString() }).eq('id', id);
        if (error) console.error('FinTrack notificações - excluir:', error);
    }

    async function createIfMissing(userId, payload) {
        if (!payload.dedupe_key) return;

        const { data: existing, error } = await db.from('notificacoes')
            .select('id,titulo,mensagem,lida,excluida')
            .eq('user_id', userId)
            .eq('dedupe_key', payload.dedupe_key)
            .limit(1);

        if (error) {
            console.error('FinTrack notificações - verificar existente:', error);
            return;
        }

        if (existing?.length) {
            const row = existing[0];
            // Uma notificação excluída pelo usuário continua excluída.
            if (row.excluida) return;
            if (row.titulo !== payload.titulo || row.mensagem !== payload.mensagem) {
                await db.from('notificacoes').update({ titulo:payload.titulo, mensagem:payload.mensagem }).eq('id', row.id);
            }
            return;
        }

        const { error: insertError } = await db.from('notificacoes').insert({
            ...payload,
            user_id:userId,
            lida:false,
            excluida:false
        });
        if (insertError) console.error('FinTrack notificações - criar:', insertError);
    }

    function todayStart() {
        const d = new Date();
        d.setHours(0,0,0,0);
        return d;
    }

    function monthKey() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
    }

    function monthRange() {
        const now = new Date();
        return {
            start:new Date(now.getFullYear(),now.getMonth(),1),
            end:new Date(now.getFullYear(),now.getMonth()+1,0,23,59,59,999)
        };
    }

    function notificationsEnabled(config, key) {
        if (config.notificacoesAtivas === false) return false;
        if (key && config[key] === false) return false;
        return true;
    }

    async function generateBudgetNotifications(userId) {
        const config = window.FinTrackPreferences?.getConfig?.() || {};
        if (!notificationsEnabled(config, 'alertaBudget')) return;

        const threshold = Math.min(100, Math.max(1, Number(config.alertaOrcamento ?? 80)));
        const { start, end } = monthRange();
        const [b, t] = await Promise.all([
            db.from('orcamentos').select('*').eq('user_id', userId),
            db.from('transacoes').select('*').eq('user_id', userId).eq('tipo','despesa')
                .gte('data', start.toISOString().slice(0,10))
                .lte('data', end.toISOString().slice(0,10))
        ]);

        if (b.error || t.error) {
            if (b.error) console.error('FinTrack notificações - orçamentos:', b.error);
            if (t.error) console.error('FinTrack notificações - transações:', t.error);
            return;
        }

        const budgets = b.data || [];
        const transactions = t.data || [];
        for (const budget of budgets) {
            const cat = window.normalizarCategoria ? window.normalizarCategoria(budget.categoria) : budget.categoria;
            const spent = transactions
                .filter(x => (window.normalizarCategoria ? window.normalizarCategoria(x.categoria) : x.categoria) === cat)
                .reduce((s,x) => s + Number(x.valor || 0), 0);
            const limit = Number(budget.limite || 0);
            if (!limit) continue;
            const pct = spent / limit * 100;
            if (pct < threshold) continue;

            const over = pct >= 100;
            await createIfMissing(userId, {
                dedupe_key:`budget:${budget.id}:${monthKey()}`,
                tipo:'budget',
                referencia_id:budget.id,
                titulo: over ? 'Orçamento ultrapassado' : 'Orçamento próximo do limite',
                mensagem:`${cat} está em ${pct.toFixed(0)}% do limite (${money(spent)} de ${money(limit)}).`
            });
        }
    }

    function looksLikeBill(text) {
        const s = String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
        return /\b(boleto|aluguel|condominio|luz|energia|agua|internet|telefone|celular|mensalidade|escola|faculdade|seguro|financiamento|parcela|cartao|fatura)\b/.test(s);
    }

    async function generateDueNotifications(userId) {
        const config = window.FinTrackPreferences?.getConfig?.() || {};
        if (!notificationsEnabled(config, 'alertaContas')) return;

        const now = todayStart();
        const end = new Date(now);
        end.setDate(end.getDate() + DAYS_AHEAD);
        const { data, error } = await db.from('transacoes').select('*')
            .eq('user_id',userId).eq('tipo','despesa')
            .gte('data',now.toISOString().slice(0,10))
            .lte('data',end.toISOString().slice(0,10));
        if (error) {
            console.error('FinTrack notificações - contas:', error);
            return;
        }

        for (const tx of (data || [])) {
            const description = tx.descricao || tx.nome || tx.titulo || tx.estabelecimento || '';
            if (!looksLikeBill(description)) continue;

            // Transação registrada não significa conta pendente.
            // Só gerar alerta de vencimento quando o próprio registro
            // informar explicitamente que está pendente/em aberto.
            // Isso evita avisar "vence amanhã" para boletos já pagos
            // ou para despesas comuns lançadas pelo cliente.
            const status = String(tx.status || tx.situacao || tx.estado || '').trim().toLowerCase();
            const pendente = [
                'pendente', 'pending', 'aberta', 'aberto', 'open',
                'aguardando', 'a pagar', 'não pago', 'nao pago'
            ].includes(status);

            const explicitamentePendente =
                tx.pago === false ||
                tx.paid === false ||
                tx.is_paid === false ||
                tx.quitado === false ||
                tx.liquidado === false ||
                pendente;

            if (!explicitamentePendente) continue;

            const d = new Date(`${tx.data}T12:00:00`);
            const days = Math.ceil((d - now) / 86400000);
            const when = days === 0 ? 'vence hoje' : days === 1 ? 'vence amanhã' : `vence em ${days} dias`;
            await createIfMissing(userId, {
                dedupe_key:`due:${tx.id}`,
                tipo:'conta',
                referencia_id:tx.id,
                titulo:'Conta próxima do vencimento',
                mensagem:`${description} ${when} • ${money(tx.valor)}.`
            });
        }
    }

    async function generateGoalNotifications(userId) {
        const config = window.FinTrackPreferences?.getConfig?.() || {};
        if (!notificationsEnabled(config, 'alertaMetas')) return;

        const keys = [`fintrackMetas:${userId}`, 'fintrackMetas'];
        let metas = [];
        for (const key of keys) {
            try {
                const parsed = JSON.parse(localStorage.getItem(key) || '[]');
                if (Array.isArray(parsed)) {
                    metas = parsed;
                    if (parsed.length) break;
                }
            } catch (_) {}
        }

        for (const meta of metas) {
            const target = Number(meta.valor || 0);
            const current = Number(meta.atual || 0);
            if (!target || current < target) continue;
            const name = meta.nome || 'Meta';
            const key = meta.id || name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'-');
            await createIfMissing(userId, {
                dedupe_key:`goal:${key}`,
                tipo:'meta',
                referencia_id:String(meta.id || ''),
                titulo:'Meta atingida!',
                mensagem:`Parabéns! Você atingiu a meta “${name}” de ${money(target)}.`
            });
        }
    }

    async function generateNotifications() {
        const user = await getUser();
        if (!user) return;

        try {
            await Promise.allSettled([
                generateBudgetNotifications(user.id),
                generateDueNotifications(user.id),
                generateGoalNotifications(user.id)
            ]);
            await updateBadge();
            window.dispatchEvent(new CustomEvent('fintrack:notifications-updated'));
        } catch (e) {
            console.error('FinTrack notificações - geração:', e);
        }
    }

    document.addEventListener('click', e => {
        const panel = document.getElementById(PANEL_ID);
        if (!panel || !panel.classList.contains('open')) return;
        if (!e.target.closest('#' + PANEL_ID) && !e.target.closest('.fintrack-notification-button')) panel.classList.remove('open');
    });

    async function init() {
        if (initPromise) return initPromise;
        initPromise = (async () => {
            ensureStyles();
            setupBell();
            await generateNotifications();
            await updateBadge();

            if (!authListenerBound && window.supabase?.auth) {
                authListenerBound = true;
                db.auth.onAuthStateChange((event) => {
                    if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                        setTimeout(() => generateNotifications(), 0);
                    }
                });
            }

            window.addEventListener('fintrack:preferences', () => {
                generateNotifications();
            });
        })();
        return initPromise;
    }

    window.FinTrackNotifications = {
        init,
        refresh: generateNotifications,
        refreshPanel,
        updateBadge
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once:true });
    } else {
        init();
    }
})();
