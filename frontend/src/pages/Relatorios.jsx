/**
 * @file Relatorios.jsx
 * @description Central de Inteligência e Relatórios com Exportação PDF Oficial.
 * @module Frontend/Pages/Relatorios
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
    PieChart, 
    Calendar, 
    Building2, 
    Printer, 
    TrendingUp, 
    FileText, 
    Package, 
    ShoppingBag,
    Filter,
    History,
    CheckCircle2,
    Cpu,
    Archive,
    Heart,
    ShoppingCart,
    Receipt
} from 'lucide-react';
import api from '../api/api';
import { hasPermission } from '../utils/auth';
import useTabelaOrdenavel from '../hooks/useTabelaOrdenavel';
import HeaderOrdenavel from '../components/HeaderOrdenavel';

export default function Relatorios({ usuarioLogado }) {
    const [abaAtiva, setAbaAtiva] = useState("consumo");
    const [carregando, setCarregando] = useState(false);
    const [dadosConsumo, setDadosConsumo] = useState(null);
    const [dadosFerramentas, setDadosFerramentas] = useState(null);
    const [dadosTI, setDadosTI] = useState(null);
    const [dadosBens, setDadosBens] = useState(null);
    const [dadosNotas, setDadosNotas] = useState(null);
    const [setores, setSetores] = useState([]);
    const [filtros, setFiltros] = useState({
        dataInicio: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        dataFim: new Date().toISOString().split('T')[0],
        setor: "",
        setorId: "",
        status: "",
        fornecedor: ""
    });

    const itensConsumoBrutos = useMemo(() => {
        if (!dadosConsumo) return [];
        if (Array.isArray(dadosConsumo.itensDiscriminados)) return dadosConsumo.itensDiscriminados;
        return (dadosConsumo.registros || []).flatMap(reg =>
            (reg.itens || []).map(item => ({
                id: item.id,
                requisicaoId: reg.id,
                dataRegistro: reg.dataRegistro,
                departamentoDestino: reg.departamentoDestino,
                mesReferencia: reg.mesReferencia,
                responsavel: reg.usuario?.nome || '—',
                descricaoProduto: item.descricaoProduto,
                quantidade: item.quantidade,
                valorUnitario: item.valorUnitario,
                subtotal: item.subtotal
            }))
        );
    }, [dadosConsumo]);

    const { dadosOrdenados: registrosConsumoExibidos, sortConfig: sortConsumo, alternarOrdenacao: onSortConsumo } = useTabelaOrdenavel(dadosConsumo?.registros || []);
    const { dadosOrdenados: itensConsumoExibidos, sortConfig: sortItensConsumo, alternarOrdenacao: onSortItensConsumo } = useTabelaOrdenavel(itensConsumoBrutos);
    const { dadosOrdenados: registrosBensExibidos, sortConfig: sortBens, alternarOrdenacao: onSortBens } = useTabelaOrdenavel(dadosBens?.registros || []);
    const { dadosOrdenados: registrosNotasExibidos, sortConfig: sortNotas, alternarOrdenacao: onSortNotas } = useTabelaOrdenavel(dadosNotas?.registros || []);
    const { dadosOrdenados: inventarioFerramentasExibido, sortConfig: sortInvFerr, alternarOrdenacao: onSortInvFerr } = useTabelaOrdenavel(dadosFerramentas?.inventario || []);
    const { dadosOrdenados: emprestimosAtivosExibidos, sortConfig: sortEmpFerr, alternarOrdenacao: onSortEmpFerr } = useTabelaOrdenavel(dadosFerramentas?.emprestimosAtivos || []);
    const { dadosOrdenados: inventarioTIExibido, sortConfig: sortInvTI, alternarOrdenacao: onSortInvTI } = useTabelaOrdenavel(dadosTI?.inventario || []);

    const totalUnidadesConsumo = useMemo(
        () => itensConsumoExibidos.reduce((acc, it) => acc + (Number(it.quantidade) || 0), 0),
        [itensConsumoExibidos]
    );

    const totalValorItensConsumo = useMemo(
        () => itensConsumoExibidos.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0),
        [itensConsumoExibidos]
    );

    const formatarDataFiltro = (isoDate) => {
        if (!isoDate) return '—';
        const partes = isoDate.split('-');
        return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : isoDate;
    };

    useEffect(() => {
        buscarSetores();
        carregarRelatorio();
    }, [abaAtiva]);

    const buscarSetores = async () => {
        try {
            const res = await api.get('/core/setores');
            setSetores(res.data);
        } catch (erro) { console.error(erro); }
    };

    const carregarRelatorio = async () => {
        try {
            setCarregando(true);
            if (abaAtiva === "consumo") {
                const query = new URLSearchParams({ dataInicio: filtros.dataInicio, dataFim: filtros.dataFim, setor: filtros.setor }).toString();
                const res = await api.get(`/relatorios/consumo?${query}`);
                setDadosConsumo(res.data);
            } else if (abaAtiva === "ferramentas") {
                const res = await api.get('/relatorios/ferramentas');
                setDadosFerramentas(res.data);
            } else if (abaAtiva === "ti") {
                const res = await api.get('/relatorios/ti');
                setDadosTI(res.data);
            } else if (abaAtiva === "bens") {
                const params = new URLSearchParams();
                if (filtros.setorId) params.set('setorId', filtros.setorId);
                if (filtros.status)  params.set('status',  filtros.status);
                params.set('dataInicio', filtros.dataInicio);
                params.set('dataFim',    filtros.dataFim);
                const res = await api.get(`/relatorios/bens-permanentes?${params.toString()}`);
                setDadosBens(res.data);
            } else if (abaAtiva === "notas") {
                const params = new URLSearchParams();
                if (filtros.status) params.set('status', filtros.status);
                if (filtros.fornecedor) params.set('fornecedor', filtros.fornecedor);
                params.set('dataInicio', filtros.dataInicio);
                params.set('dataFim', filtros.dataFim);
                const res = await api.get(`/relatorios/notas-fiscais?${params.toString()}`);
                setDadosNotas(res.data);
            }
        } catch (erro) {
            console.error(erro);
        } finally {
            setCarregando(false);
        }
    };

    const logoSetor = useMemo(() => {
        const setorFiltro = (filtros.setor || '').toUpperCase();
        
        if (setorFiltro.includes('CIVIL') || setorFiltro.includes('PC')) {
            return { path: '/logo-pc.png', nome: 'POLÍCIA CIVIL' };
        }
        if (setorFiltro.includes('MILITAR') || setorFiltro.includes('PM')) {
            return { path: '/logo-pm.png', nome: 'POLÍCIA MILITAR' };
        }

        if (abaAtiva === 'consumo' && dadosConsumo?.registros?.length > 0) {
            const depts = Array.from(new Set(dadosConsumo.registros.map(r => (r.departamentoDestino || '').toUpperCase())));
            if (depts.length === 1) {
                if (depts[0].includes('CIVIL')) return { path: '/logo-pc.png', nome: 'POLÍCIA CIVIL' };
                if (depts[0].includes('MILITAR')) return { path: '/logo-pm.png', nome: 'POLÍCIA MILITAR' };
            }
        }

        return null;
    }, [filtros.setor, abaAtiva, dadosConsumo]);

    const handlePrint = () => window.print();

    return (
        <div className="p-4 lg:p-8 max-w-7xl mx-auto animate-in fade-in duration-500 print:p-0 print:max-w-none print:m-0">
            
            {/* ================= CABEÇALHO OFICIAL (APARECE APENAS NO PDF/PRINT) ================= */}
            <div className="hidden print:flex flex-col mb-8 pb-6 border-b-2 border-slate-900">
                <div className="flex items-center justify-between gap-4 mb-4">
                    {/* Logo Prefeitura */}
                    <div className="w-48 flex items-center justify-start">
                        <img src="/logo-completo.png" alt="Prefeitura Municipal de Iguatama" className="h-16 w-auto object-contain" />
                    </div>

                    {/* Títulos Centrais */}
                    <div className="flex-1 text-center">
                        <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
                            Prefeitura Municipal de Iguatama
                        </h1>
                        <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mt-0.5">
                            Estado de Minas Gerais
                        </p>
                        {logoSetor && (
                            <div className="mt-1">
                                <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider bg-slate-100 py-0.5 px-3 rounded-full border border-slate-300">
                                    {logoSetor.nome}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Logo Específico (Polícia Civil / Militar) ou Emblema */}
                    <div className="w-48 flex items-center justify-end">
                        {logoSetor ? (
                            <img src={logoSetor.path} alt={logoSetor.nome} className="h-16 w-auto object-contain max-w-[150px]" />
                        ) : (
                            <img src="/logo-circular.png" alt="Emblema Municipal" className="h-14 w-auto object-contain" />
                        )}
                    </div>
                </div>

                {/* Banner do Nome do Relatório */}
                <div className="w-full bg-slate-900 text-white py-2 px-4 rounded-lg text-center shadow-sm">
                    <h2 className="text-sm font-black uppercase tracking-widest">
                        RELATÓRIO: {abaAtiva === 'consumo' ? 'MATERIAIS DE CONSUMO' : abaAtiva === 'ti' ? 'INVENTÁRIO DE TI' : abaAtiva === 'notas' ? 'NOTAS FISCAIS DO ALMOXARIFADO' : 'GESTÃO DE PATRIMÔNIO E FERRAMENTAS'}
                    </h2>
                </div>

                {/* Barra de Informações do Documento */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-[10px] font-bold text-slate-700 uppercase">
                    <div><span className="text-slate-400 font-normal">PERÍODO:</span> {formatarDataFiltro(filtros.dataInicio)} até {formatarDataFiltro(filtros.dataFim)}</div>
                    {abaAtiva === 'consumo' && (
                        <div><span className="text-slate-400 font-normal">SETOR:</span> {filtros.setor || 'TODOS'}</div>
                    )}
                    <div><span className="text-slate-400 font-normal">EMITIDO POR:</span> {usuarioLogado?.nome || 'ADMINISTRADOR'}</div>
                    <div><span className="text-slate-400 font-normal">EXTRAÍDO EM:</span> {new Date().toLocaleString('pt-BR')}</div>
                </div>
            </div>

            {/* HEADER INTERATIVO (SOME NO PRINT) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 print:hidden">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-3 tracking-tight">
                        <div className="bg-slate-900 p-2.5 rounded-2xl shadow-xl shadow-slate-200">
                            <PieChart className="w-6 h-6 text-white" />
                        </div>
                        Insights & Relatórios
                    </h1>
                </div>
                <button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-black flex items-center justify-center gap-2 shadow-xl shadow-blue-100 transition-all active:scale-95">
                    <Printer className="w-5 h-5" /> Gerar PDF Oficial
                </button>
            </div>

            {/* SELEÇÃO E FILTROS (SOME NO PRINT) */}
            <div className="print:hidden">
                <div className="flex flex-wrap md:flex-nowrap bg-slate-200/50 p-1 rounded-xl w-full max-w-4xl mb-8 gap-1">
                    <button onClick={() => setAbaAtiva("consumo")} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${abaAtiva === "consumo" ? "bg-white text-blue-600 shadow-md" : "text-slate-500 hover:text-slate-700"}`}>
                        <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 
                        <span className="hidden sm:inline">Materiais de </span>Consumo
                    </button>
                    <button onClick={() => setAbaAtiva("ferramentas")} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${abaAtiva === "ferramentas" ? "bg-white text-blue-600 shadow-md" : "text-slate-500 hover:text-slate-700"}`}>
                        <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 
                        <span className="hidden sm:inline">Ferramentas / </span>Patrimônio
                    </button>
                    <button onClick={() => setAbaAtiva("bens")} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${abaAtiva === "bens" ? "bg-white text-violet-600 shadow-md" : "text-slate-500 hover:text-slate-700"}`}>
                        <Archive className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 
                        <span className="hidden sm:inline">Bens </span>Permanentes
                    </button>
                    <button onClick={() => setAbaAtiva("notas")} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${abaAtiva === "notas" ? "bg-white text-emerald-600 shadow-md" : "text-slate-500 hover:text-slate-700"}`}>
                        <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 
                        <span className="hidden sm:inline">Notas </span>Fiscais
                    </button>
                    {hasPermission(usuarioLogado, "TI") && (
                        <button onClick={() => setAbaAtiva("ti")} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-[10px] sm:text-sm font-bold rounded-lg transition-all ${abaAtiva === "ti" ? "bg-white text-blue-600 shadow-md" : "text-slate-500 hover:text-slate-700"}`}>
                            <Cpu className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 
                            TI
                        </button>
                    )}
                </div>

                <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm mb-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Data Inicial</label>
                            <input type="date" value={filtros.dataInicio} onChange={(e) => setFiltros({...filtros, dataInicio: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Data Final</label>
                            <input type="date" value={filtros.dataFim} onChange={(e) => setFiltros({...filtros, dataFim: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                        </div>
                        {abaAtiva === "consumo" && (
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Setor</label>
                                <select value={filtros.setor} onChange={(e) => setFiltros({...filtros, setor: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                                    <option value="">Todos</option>
                                    {setores.map(s => <option key={s.id} value={s.nome}>{s.nome}</option>)}
                                </select>
                            </div>
                        )}
                        {abaAtiva === "bens" && (
                            <>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Setor</label>
                                    <select value={filtros.setorId} onChange={(e) => setFiltros({...filtros, setorId: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                                        <option value="">Todos</option>
                                        {setores.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Status</label>
                                    <select value={filtros.status} onChange={(e) => setFiltros({...filtros, status: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                                        <option value="">Todos</option>
                                        <option value="ATIVO">Ativo</option>
                                        <option value="INATIVO">Inativo</option>
                                        <option value="MANUTENÇÃO">Manutenção</option>
                                        <option value="BAIXADO">Baixado</option>
                                    </select>
                                </div>
                            </>
                        )}
                        {abaAtiva === "notas" && (
                            <>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Fornecedor</label>
                                    <input type="text" placeholder="Razão Social..." value={filtros.fornecedor} onChange={(e) => setFiltros({...filtros, fornecedor: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-500 uppercase ml-1">Status</label>
                                    <select value={filtros.status} onChange={(e) => setFiltros({...filtros, status: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                                        <option value="">Todos</option>
                                        <option value="RECEBIDO">Recebido (Já chegou)</option>
                                        <option value="CONFERIDO">Conferido</option>
                                        <option value="PENDENTE">Pendente</option>
                                        <option value="CANCELADO">Cancelado</option>
                                    </select>
                                </div>
                            </>
                        )}
                        <button onClick={carregarRelatorio} disabled={carregando} className="bg-slate-900 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95">
                            {carregando ? "Processando..." : <><TrendingUp className="w-4 h-4" /> Analisar Dados</>}
                        </button>
                    </div>
                </div>
            </div>

            {/* CONTEÚDO ANALÍTICO (SOME NO PRINT) */}
            <div className="print:hidden">
                {abaAtiva === "consumo" && dadosConsumo && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-in fade-in slide-in-from-top-4">
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Custo Total</p>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{dadosConsumo.resumo.totalGeral.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</h2>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Itens Movimentados</p>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">
                                {dadosConsumo.resumo.totalItens} <span className="text-xs font-medium text-slate-400 tracking-normal">itens</span>
                            </h2>
                            <p className="text-[11px] font-bold text-slate-500 mt-1">
                                {(dadosConsumo.resumo.totalUnidades ?? totalUnidadesConsumo).toLocaleString('pt-BR')} unid. no total
                            </p>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Requisições</p>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{dadosConsumo.resumo.quantidadeRequisicoes}</h2>
                        </div>
                    </div>
                )}

                {abaAtiva === "bens" && dadosBens && (
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8 animate-in fade-in slide-in-from-top-4">
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Bens</p>
                            <h2 className="text-2xl font-black text-slate-900">{dadosBens.resumo.totalBens}</h2>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Ativos</p>
                            <h2 className="text-2xl font-black text-emerald-600">{dadosBens.resumo.totalAtivos}</h2>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Adquiridos</p>
                            <h2 className="text-2xl font-black text-blue-600">{dadosBens.resumo.totalAdquiridos}</h2>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-pink-100 shadow-sm">
                            <p className="text-[10px] font-black text-pink-400 uppercase tracking-widest mb-1">Doações</p>
                            <h2 className="text-2xl font-black text-pink-600">{dadosBens.resumo.totalDoacoes}</h2>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor Total</p>
                            <h2 className="text-lg font-black text-slate-900 leading-tight">{dadosBens.resumo.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</h2>
                        </div>
                    </div>
                )}

                {abaAtiva === "ti" && dadosTI && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 animate-in fade-in slide-in-from-top-4">
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Itens de TI</p>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{dadosTI.resumo.totalFerramentas}</h2>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Categorias</p>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">{dadosTI.resumo.totalTipos}</h2>
                        </div>
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm border-l-4 border-l-blue-600">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Empréstimos Ativos</p>
                            <h2 className="text-3xl font-black text-blue-600 tracking-tighter">{dadosTI.resumo.totalEmprestadas}</h2>
                        </div>
                    </div>
                )}

                {abaAtiva === "notas" && dadosNotas && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 animate-in fade-in slide-in-from-top-4">
                        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Faturado</p>
                            <h2 className="text-2xl font-black text-slate-900 tracking-tighter">{dadosNotas.resumo.totalFaturado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</h2>
                        </div>
                        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total de Notas</p>
                            <h2 className="text-2xl font-black text-slate-900 tracking-tighter">{dadosNotas.resumo.quantidadeNotas}</h2>
                        </div>
                        <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-sm">
                            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Recebidas / Conferidas</p>
                            <h2 className="text-2xl font-black text-emerald-700 tracking-tighter">{dadosNotas.resumo.notasRecebidas + dadosNotas.resumo.notasConferidas}</h2>
                        </div>
                        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Média por NF</p>
                            <h2 className="text-2xl font-black text-slate-900 tracking-tighter">{dadosNotas.resumo.valorMedio.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</h2>
                        </div>
                    </div>
                )}
            </div>

            {/* ================= TABELAS OFICIAIS (ESSA É A PARTE QUE FICA NO PDF) ================= */}
            <div className="bg-white rounded-3xl print:rounded-none overflow-hidden print:overflow-visible">
                {carregando ? (
                    <div className="p-20 text-center text-slate-400 animate-pulse font-black uppercase text-xs tracking-widest print:hidden">Gerando Documento...</div>
                ) : abaAtiva === "notas" && dadosNotas ? (
                    <div className="print:block">
                        <table className="w-full text-left border-collapse border border-slate-300">
                            <thead>
                                <tr className="bg-slate-100 print:bg-slate-200 border-b-2 border-slate-300 text-[10px] font-black text-slate-700 uppercase tracking-widest">
                                    <HeaderOrdenavel campo="dataRecebimento" label="Data Entrada" sortConfig={sortNotas} onSort={onSortNotas} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="numeroNota" label="Nº NF / Sér." sortConfig={sortNotas} onSort={onSortNotas} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="fornecedor" label="Fornecedor / Razão Social" sortConfig={sortNotas} onSort={onSortNotas} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="numeroEmpenho" label="Empenho" sortConfig={sortNotas} onSort={onSortNotas} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="status" label="Status" align="center" sortConfig={sortNotas} onSort={onSortNotas} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="valorTotal" label="Valor Total (R$)" align="right" sortConfig={sortNotas} onSort={onSortNotas} />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {registrosNotasExibidos.map(nota => (
                                    <tr key={nota.id} className="text-[11px] font-medium print:break-inside-avoid">
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-mono">{new Date(nota.dataRecebimento).toLocaleDateString('pt-BR')}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-mono font-black text-emerald-800">NF #{nota.numeroNota} (Sér. {nota.serie || '1'})</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-bold uppercase">{nota.fornecedor}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-semibold">{nota.numeroEmpenho || '—'}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 text-center font-black uppercase">{nota.status}</td>
                                        <td className="px-4 py-2.5 text-right font-black">{nota.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-slate-900 text-white font-black text-sm uppercase">
                                <tr>
                                    <td colSpan="5" className="px-4 py-3 text-right border-r border-slate-700">Total Faturado Consolidado:</td>
                                    <td className="px-4 py-3 text-right">{dadosNotas.resumo.totalFaturado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                ) : abaAtiva === "consumo" && dadosConsumo ? (
                    <div className="space-y-10 print:space-y-6">
                        {/* BLOCO 1: RESUMO DAS REQUISIÇÕES */}
                        <div className="space-y-4 print:space-y-2">
                            <div className="flex items-center justify-between px-1">
                                <h3 className="text-xs font-black uppercase border-l-4 border-slate-900 pl-3 text-slate-800 tracking-wider">
                                    Resumo das Requisições ({registrosConsumoExibidos.length})
                                </h3>
                            </div>

                            {/* Tabela Desktop e PDF */}
                            <div className="hidden md:block print:block">
                                <table className="w-full text-left border-collapse border border-slate-300">
                                    <thead>
                                        <tr className="bg-slate-100 print:bg-slate-200 border-b-2 border-slate-300 text-[10px] font-black text-slate-700 uppercase tracking-widest">
                                            <HeaderOrdenavel campo="dataRegistro" label="Data" sortConfig={sortConsumo} onSort={onSortConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="departamentoDestino" label="Departamento Destino" sortConfig={sortConsumo} onSort={onSortConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="mesReferencia" label="Mês Ref." sortConfig={sortConsumo} onSort={onSortConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="usuario.nome" label="Responsável" sortConfig={sortConsumo} onSort={onSortConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="valorTotal" label="Valor Total" align="right" sortConfig={sortConsumo} onSort={onSortConsumo} />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {registrosConsumoExibidos.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="px-6 py-8 text-center text-xs text-slate-400 italic">
                                                    Nenhuma requisição encontrada para o período e setor selecionados.
                                                </td>
                                            </tr>
                                        ) : (
                                            registrosConsumoExibidos.map(reg => (
                                                <tr key={reg.id} className="text-[11px] font-medium print:break-inside-avoid">
                                                    <td className="px-6 py-3 border-r border-slate-200 font-mono">{new Date(reg.dataRegistro).toLocaleDateString('pt-BR')}</td>
                                                    <td className="px-6 py-3 border-r border-slate-200 font-black uppercase">{reg.departamentoDestino}</td>
                                                    <td className="px-6 py-3 border-r border-slate-200 font-bold">{reg.mesReferencia}</td>
                                                    <td className="px-6 py-3 border-r border-slate-200 uppercase">{reg.usuario?.nome || '—'}</td>
                                                    <td className="px-6 py-3 text-right font-black">{Number(reg.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    <tfoot className="bg-slate-900 text-white font-black text-sm uppercase">
                                        <tr>
                                            <td colSpan="4" className="px-6 py-4 text-right border-r border-slate-700">Total Consolidado:</td>
                                            <td className="px-6 py-4 text-right">{Number(dadosConsumo.resumo.totalGeral || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* Cards Mobile (Somente Tela) */}
                            <div className="md:hidden print:hidden space-y-3">
                                {registrosConsumoExibidos.length === 0 ? (
                                    <div className="p-8 text-center text-xs text-slate-400 italic border border-slate-200 rounded-2xl">
                                        Nenhuma requisição encontrada para o período e setor selecionados.
                                    </div>
                                ) : (
                                    registrosConsumoExibidos.map(reg => (
                                        <div key={reg.id} className="p-4 border border-slate-200 rounded-2xl bg-slate-50/50 space-y-2">
                                            <div className="flex items-center justify-between text-[10px]">
                                                <span className="font-mono text-slate-500">{new Date(reg.dataRegistro).toLocaleDateString('pt-BR')}</span>
                                                <span className="px-2 py-0.5 bg-slate-200/70 text-slate-700 rounded font-black uppercase">{reg.mesReferencia}</span>
                                            </div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-xs font-black text-slate-900 uppercase">{reg.departamentoDestino}</p>
                                                    <p className="text-[10px] text-slate-500 uppercase mt-0.5">Resp.: {reg.usuario?.nome || '—'}</p>
                                                </div>
                                                <p className="text-sm font-black text-slate-900 whitespace-nowrap">
                                                    {Number(reg.valorTotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                                <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between text-xs font-black uppercase">
                                    <span>Total Consolidado</span>
                                    <span>{Number(dadosConsumo.resumo.totalGeral || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                </div>
                            </div>
                        </div>

                        {/* BLOCO 2: DISCRIMINAÇÃO DOS ITENS RETIRADOS */}
                        <div className="space-y-4 print:space-y-2">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-1">
                                <h3 className="text-xs font-black uppercase border-l-4 border-blue-600 pl-3 text-slate-800 tracking-wider">
                                    Discriminação dos Itens Retirados ({itensConsumoExibidos.length})
                                </h3>
                                <span className="text-[11px] font-bold text-slate-500 pl-4 sm:pl-0">
                                    Total de unidades: <strong className="text-slate-900">{totalUnidadesConsumo.toLocaleString('pt-BR')}</strong>
                                </span>
                            </div>

                            {/* Tabela Desktop e PDF */}
                            <div className="hidden md:block print:block">
                                <table className="w-full text-left border-collapse border border-slate-300">
                                    <thead>
                                        <tr className="bg-slate-100 print:bg-slate-200 border-b-2 border-slate-300 text-[10px] font-black text-slate-700 uppercase tracking-widest">
                                            <HeaderOrdenavel campo="dataRegistro" label="Data" sortConfig={sortItensConsumo} onSort={onSortItensConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="departamentoDestino" label="Setor / Destino" sortConfig={sortItensConsumo} onSort={onSortItensConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="descricaoProduto" label="Material / Descrição" sortConfig={sortItensConsumo} onSort={onSortItensConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="quantidade" label="Qtd." align="center" sortConfig={sortItensConsumo} onSort={onSortItensConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="valorUnitario" label="Vlr. Unit." align="right" sortConfig={sortItensConsumo} onSort={onSortItensConsumo} className="border-r border-slate-300" />
                                            <HeaderOrdenavel campo="subtotal" label="Subtotal" align="right" sortConfig={sortItensConsumo} onSort={onSortItensConsumo} />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {itensConsumoExibidos.length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="px-6 py-8 text-center text-xs text-slate-400 italic">
                                                    Nenhum item discriminado para o período e setor selecionados.
                                                </td>
                                            </tr>
                                        ) : (
                                            itensConsumoExibidos.map((item, idx) => (
                                                <tr key={`${item.requisicaoId}-${item.id ?? idx}`} className="text-[11px] font-medium print:break-inside-avoid">
                                                    <td className="px-4 py-2.5 border-r border-slate-200 font-mono whitespace-nowrap">
                                                        {new Date(item.dataRegistro).toLocaleDateString('pt-BR')}
                                                    </td>
                                                    <td className="px-4 py-2.5 border-r border-slate-200">
                                                        <div className="font-bold uppercase leading-tight">{item.departamentoDestino}</div>
                                                        {item.responsavel && (
                                                            <div className="text-[9px] text-slate-500 uppercase mt-0.5">Resp.: {item.responsavel}</div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-2.5 border-r border-slate-200 font-bold text-slate-900">
                                                        {item.descricaoProduto}
                                                    </td>
                                                    <td className="px-4 py-2.5 border-r border-slate-200 text-center font-black">
                                                        {Number(item.quantidade || 0).toLocaleString('pt-BR')}
                                                    </td>
                                                    <td className="px-4 py-2.5 border-r border-slate-200 text-right font-mono whitespace-nowrap">
                                                        {Number(item.valorUnitario || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right font-black whitespace-nowrap">
                                                        {Number(item.subtotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                    <tfoot className="bg-slate-900 text-white font-black text-xs uppercase">
                                        <tr>
                                            <td colSpan="3" className="px-4 py-3 text-right border-r border-slate-700">Total Discriminado:</td>
                                            <td className="px-4 py-3 text-center border-r border-slate-700">{totalUnidadesConsumo.toLocaleString('pt-BR')}</td>
                                            <td className="px-4 py-3 text-right border-r border-slate-700 text-slate-400">—</td>
                                            <td className="px-4 py-3 text-right text-sm">{totalValorItensConsumo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            {/* Cards Mobile (Somente Tela) */}
                            <div className="md:hidden print:hidden space-y-3">
                                {itensConsumoExibidos.length === 0 ? (
                                    <div className="p-8 text-center text-xs text-slate-400 italic border border-slate-200 rounded-2xl">
                                        Nenhum item discriminado para o período e setor selecionados.
                                    </div>
                                ) : (
                                    itensConsumoExibidos.map((item, idx) => (
                                        <div key={`${item.requisicaoId}-${item.id ?? idx}`} className="p-4 border border-slate-200 rounded-2xl bg-white shadow-xs space-y-2">
                                            <div className="flex items-center justify-between text-[10px]">
                                                <span className="font-mono text-slate-500">{new Date(item.dataRegistro).toLocaleDateString('pt-BR')}</span>
                                                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-black uppercase truncate max-w-[60%]">
                                                    {item.departamentoDestino}
                                                </span>
                                            </div>
                                            <p className="text-xs font-black text-slate-900 leading-snug">{item.descricaoProduto}</p>
                                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                                                <span className="font-bold text-slate-500">
                                                    {Number(item.quantidade || 0).toLocaleString('pt-BR')}x {Number(item.valorUnitario || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                </span>
                                                <span className="font-black text-slate-900">
                                                    {Number(item.subtotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                </span>
                                            </div>
                                            {item.responsavel && (
                                                <p className="text-[9px] text-slate-400 uppercase font-bold">Resp.: {item.responsavel}</p>
                                            )}
                                        </div>
                                    ))
                                )}
                                <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between text-xs font-black uppercase">
                                    <span>Total ({totalUnidadesConsumo.toLocaleString('pt-BR')} unid.)</span>
                                    <span>{totalValorItensConsumo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : abaAtiva === "bens" && dadosBens ? (
                    <div className="print:block">
                        <table className="w-full text-left border-collapse border border-slate-300">
                            <thead>
                                <tr className="bg-slate-100 print:bg-slate-200 border-b-2 border-slate-300 text-[10px] font-black text-slate-700 uppercase tracking-widest">
                                    <HeaderOrdenavel campo="numeroPatrimonio" label="Nº Patrimônio" sortConfig={sortBens} onSort={onSortBens} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="descricao" label="Descrição" sortConfig={sortBens} onSort={onSortBens} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="setor.nome" label="Setor" sortConfig={sortBens} onSort={onSortBens} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="dataEntrada" label="Entrada" sortConfig={sortBens} onSort={onSortBens} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="origem" label="Origem / Doador" align="center" sortConfig={sortBens} onSort={onSortBens} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="status" label="Status" align="center" sortConfig={sortBens} onSort={onSortBens} className="border-r border-slate-300" />
                                    <HeaderOrdenavel campo="valorBem" label="Valor (R$)" align="right" sortConfig={sortBens} onSort={onSortBens} />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {registrosBensExibidos.map(bem => (
                                    <tr key={bem.id} className="text-[11px] font-medium print:break-inside-avoid">
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-mono font-black text-violet-700">{bem.numeroPatrimonio}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-semibold">{bem.descricao}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-bold uppercase">{bem.setor?.nome || '—'}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 font-mono">{new Date(bem.dataEntrada).toLocaleDateString('pt-BR')}</td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 text-center align-middle">
                                            {bem.origem === 'DOACAO'
                                                ? <div className="flex flex-col items-center justify-center"><span className="font-black text-pink-700">Doação</span><span className="text-[9px] text-slate-600 font-bold leading-tight mt-0.5">{bem.doador || 'Não informado'}</span></div>
                                                : <span className="font-black text-blue-700">Adquirido</span>
                                            }
                                        </td>
                                        <td className="px-4 py-2.5 border-r border-slate-200 text-center font-black uppercase">{bem.status}</td>
                                        <td className="px-4 py-2.5 text-right font-black">
                                            {bem.valorBem != null ? bem.valorBem.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-slate-900 text-white font-black text-sm uppercase">
                                <tr>
                                    <td colSpan="6" className="px-4 py-3 text-right border-r border-slate-700">Valor Total Registrado:</td>
                                    <td className="px-4 py-3 text-right">{dadosBens.resumo.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                ) : abaAtiva === "ferramentas" && dadosFerramentas ? (
                    <div className="space-y-10">
                        {/* Tabela de Inventário */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase border-l-4 border-slate-900 pl-3">Inventário de Patrimônio</h3>
                            <table className="w-full text-left border-collapse border border-slate-300">
                                <thead className="bg-slate-100 border-b-2 border-slate-300 text-[10px] font-black uppercase">
                                    <tr>
                                        <HeaderOrdenavel campo="nome" label="Ferramenta / Descrição" sortConfig={sortInvFerr} onSort={onSortInvFerr} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="codigoPatrimonio" label="Patrimônio" sortConfig={sortInvFerr} onSort={onSortInvFerr} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="quantidadeTotal" label="Total" align="center" sortConfig={sortInvFerr} onSort={onSortInvFerr} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="qtdDisponivel" label="Disponível" align="center" sortConfig={sortInvFerr} onSort={onSortInvFerr} />
                                    </tr>
                                </thead>
                                <tbody>
                                    {inventarioFerramentasExibido.map(inv => (
                                        <tr key={inv.id} className="text-[11px] font-medium border-b border-slate-200">
                                            <td className="px-6 py-3 border-r border-slate-200 font-black uppercase">{inv.nome}</td>
                                            <td className="px-6 py-3 border-r border-slate-200 font-mono">{inv.codigoPatrimonio || "S/N"}</td>
                                            <td className="px-6 py-3 text-center border-r border-slate-200 font-bold">{inv.quantidadeTotal}</td>
                                            <td className="px-6 py-3 text-center font-black text-blue-600">{inv.qtdDisponivel}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Tabela de Empréstimos Ativos */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase border-l-4 border-blue-600 pl-3">Empréstimos em Campo (Pendentes)</h3>
                            <table className="w-full text-left border-collapse border border-slate-300">
                                <thead className="bg-slate-100 border-b-2 border-slate-300 text-[10px] font-black uppercase">
                                    <tr>
                                        <HeaderOrdenavel campo="usuario.nome" label="Funcionário" sortConfig={sortEmpFerr} onSort={onSortEmpFerr} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="ferramenta.nome" label="Material Retirado" sortConfig={sortEmpFerr} onSort={onSortEmpFerr} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="dataSaida" label="Data de Saída" sortConfig={sortEmpFerr} onSort={onSortEmpFerr} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="status" label="Status" align="center" sortConfig={sortEmpFerr} onSort={onSortEmpFerr} />
                                    </tr>
                                </thead>
                                <tbody>
                                    {emprestimosAtivosExibidos.map(emp => (
                                        <tr key={emp.id} className="text-[11px] font-medium border-b border-slate-200">
                                            <td className="px-6 py-3 border-r border-slate-200 font-black uppercase">{emp.usuario.nome}</td>
                                            <td className="px-6 py-3 border-r border-slate-200 font-bold">{emp.ferramenta.nome}</td>
                                            <td className="px-6 py-3 border-r border-slate-200 font-mono">{new Date(emp.dataSaida).toLocaleDateString()}</td>
                                            <td className="px-6 py-3 text-center uppercase font-black text-amber-600">Pendente</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : abaAtiva === "ti" && dadosTI ? (
                    <div className="space-y-10">
                        {/* Tabela de Inventário TI */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase border-l-4 border-blue-600 pl-3">Inventário Exclusivo - TI</h3>
                            <table className="w-full text-left border-collapse border border-slate-300">
                                <thead className="bg-slate-50 border-b-2 border-slate-300 text-[10px] font-black uppercase">
                                    <tr>
                                        <HeaderOrdenavel campo="nome" label="Item / Hardware" sortConfig={sortInvTI} onSort={onSortInvTI} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="codigoPatrimonio" label="Patrimônio" sortConfig={sortInvTI} onSort={onSortInvTI} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="quantidadeTotal" label="Total" align="center" sortConfig={sortInvTI} onSort={onSortInvTI} className="border-r border-slate-300" />
                                        <HeaderOrdenavel campo="qtdDisponivel" label="Disponível" align="center" sortConfig={sortInvTI} onSort={onSortInvTI} />
                                    </tr>
                                </thead>
                                <tbody>
                                    {inventarioTIExibido.map(inv => (
                                        <tr key={inv.id} className="text-[11px] font-medium border-b border-slate-200">
                                            <td className="px-6 py-3 border-r border-slate-200 font-black uppercase">{inv.nome}</td>
                                            <td className="px-6 py-3 border-r border-slate-200 font-mono">{inv.codigoPatrimonio || "S/N"}</td>
                                            <td className="px-6 py-3 text-center border-r border-slate-200 font-bold">{inv.quantidadeTotal}</td>
                                            <td className="px-6 py-3 text-center font-black text-blue-600">{inv.qtdDisponivel}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Tabela de Empréstimos TI */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-black uppercase border-l-4 border-slate-900 pl-3">Responsáveis por Equipamentos (TI)</h3>
                            <table className="w-full text-left border-collapse border border-slate-300">
                                <thead className="bg-slate-50 border-b-2 border-slate-300 text-[10px] font-black uppercase">
                                    <tr>
                                        <th className="px-6 py-4 border-r border-slate-300">Servidor</th>
                                        <th className="px-6 py-4 border-r border-slate-300">Equipamento</th>
                                        <th className="px-6 py-4 border-r border-slate-300">Data de Entrega</th>
                                        <th className="px-6 py-4 text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dadosTI.emprestimosAtivos.map(emp => (
                                        <tr key={emp.id} className="text-[11px] font-medium border-b border-slate-200">
                                            <td className="px-6 py-3 border-r border-slate-200 font-black uppercase">{emp.usuario.nome}</td>
                                            <td className="px-6 py-3 border-r border-slate-200 font-bold">{emp.ferramenta.nome}</td>
                                            <td className="px-6 py-3 border-r border-slate-200 font-mono">{new Date(emp.dataSaida).toLocaleDateString()}</td>
                                            <td className="px-6 py-3 text-center uppercase font-black text-blue-600">Em Uso</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="p-20 text-center text-slate-400 italic print:hidden">Utilize os filtros para gerar os dados.</div>
                )}
            </div>

            {/* RODAPÉ OFICIAL (APARECE APENAS NO PDF) */}
            <div className="hidden print:flex flex-col items-center mt-16 pt-8 border-t border-slate-300 gap-8 print:break-inside-avoid">
                <div className="flex justify-center w-full">
                    <div className="flex flex-col items-center gap-2">
                        <div className="w-64 border-t-2 border-slate-900"></div>
                        <p className="text-[11px] font-black uppercase text-slate-900 tracking-wider">Responsável pelo Almoxarifado</p>
                    </div>
                </div>
                <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest text-center">
                    Documento Gerado Eletronicamente pelo Sistema de Gestão Integrada - Iguatama/MG
                </div>
            </div>
        </div>
    );
}
