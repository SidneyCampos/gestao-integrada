/**
 * @file NotasFiscais.jsx
 * @description Gestão e controle de Notas Fiscais no Almoxarifado Central.
 * Permite lançar entradas com DANFE/Empenho, detalhar itens faturados e atualizar status.
 * @module Frontend/Pages/Almoxarifado/NotasFiscais
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
    Receipt, 
    Plus, 
    Search, 
    Filter, 
    FileText, 
    CheckCircle2, 
    Clock, 
    AlertCircle, 
    Trash2, 
    Eye, 
    Check, 
    Building2, 
    Calendar, 
    DollarSign,
    Package,
    X,
    Edit3
} from 'lucide-react';
import api from '../../api/api';
import useTabelaOrdenavel from '../../hooks/useTabelaOrdenavel';
import HeaderOrdenavel from '../../components/HeaderOrdenavel';
import Modal from '../../components/Modal';

export default function NotasFiscais({ usuarioLogado }) {
    const [notas, setNotas] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [busca, setBusca] = useState('');
    const [filtroStatus, setFiltroStatus] = useState('');

    // Modais
    const [modalCadastroAberto, setModalCadastroAberto] = useState(false);
    const [modalDetalhesAberto, setModalDetalhesAberto] = useState(false);
    const [notaSelecionada, setNotaSelecionada] = useState(null);

    // Form de Cadastro / Edição
    const formVazio = {
        id: null,
        numeroNota: '',
        serie: '1',
        chaveAcesso: '',
        fornecedor: '',
        cnpjFornecedor: '',
        numeroEmpenho: '',
        dataEmissao: new Date().toISOString().split('T')[0],
        dataRecebimento: new Date().toISOString().split('T')[0],
        status: 'RECEBIDO',
        observacoes: '',
        itens: [
            { idTemp: 1, codigoProduto: '', descricao: '', unidade: 'UN', quantidade: 1, valorUnitario: 0, valorTotal: 0 }
        ]
    };
    const [formData, setFormData] = useState(formVazio);

    useEffect(() => {
        carregarNotas();
    }, []);

    const carregarNotas = async () => {
        try {
            setCarregando(true);
            const res = await api.get('/almoxarifado/notas-fiscais');
            setNotas(res.data);
        } catch (erro) {
            console.error("[NOTAS_FISCAIS_FETCH_ERROR]", erro);
            alert("Erro ao carregar lista de notas fiscais.");
        } finally {
            setCarregando(false);
        }
    };

    // Filtragem local
    const notasFiltradas = useMemo(() => {
        return notas.filter(nota => {
            const combinaStatus = !filtroStatus || nota.status === filtroStatus;
            const termo = busca.toLowerCase().trim();
            const combinaBusca = !termo || (
                (nota.numeroNota || '').toLowerCase().includes(termo) ||
                (nota.fornecedor || '').toLowerCase().includes(termo) ||
                (nota.numeroEmpenho || '').toLowerCase().includes(termo) ||
                (nota.chaveAcesso || '').toLowerCase().includes(termo) ||
                (nota.observacoes || '').toLowerCase().includes(termo)
            );
            return combinaStatus && combinaBusca;
        });
    }, [notas, filtroStatus, busca]);

    // Ordenação de Tabela (MANDATÓRIO pela regra do projeto)
    const { dadosOrdenados: notasExibidas, sortConfig, alternarOrdenacao } = useTabelaOrdenavel(notasFiltradas);

    // Métricas agregadas
    const metricas = useMemo(() => {
        const totalFaturado = notasFiltradas.reduce((acc, n) => acc + (n.valorTotal || 0), 0);
        const quantidade = notasFiltradas.length;
        const recebidas = notasFiltradas.filter(n => n.status === 'RECEBIDO').length;
        const conferidas = notasFiltradas.filter(n => n.status === 'CONFERIDO').length;
        const pendentes = notasFiltradas.filter(n => n.status === 'PENDENTE').length;

        return { totalFaturado, quantidade, recebidas, conferidas, pendentes };
    }, [notasFiltradas]);

    // Handlers do Formulário de Cadastro
    const handleAbrirNovoModal = () => {
        setFormData({
            ...formVazio,
            dataEmissao: new Date().toISOString().split('T')[0],
            dataRecebimento: new Date().toISOString().split('T')[0],
        });
        setModalCadastroAberto(true);
    };

    const handleAdicionarItemRow = () => {
        setFormData(prev => ({
            ...prev,
            itens: [
                ...prev.itens,
                { idTemp: Date.now(), codigoProduto: '', descricao: '', unidade: 'UN', quantidade: 1, valorUnitario: 0, valorTotal: 0 }
            ]
        }));
    };

    const handleRemoverItemRow = (idTemp) => {
        if (formData.itens.length <= 1) {
            alert("A nota fiscal deve conter ao menos um item.");
            return;
        }
        setFormData(prev => ({
            ...prev,
            itens: prev.itens.filter(i => i.idTemp !== idTemp)
        }));
    };

    const handleItemChange = (idTemp, field, value) => {
        setFormData(prev => {
            const novosItens = prev.itens.map(item => {
                if (item.idTemp !== idTemp) return item;
                const atualizado = { ...item, [field]: value };
                if (field === 'quantidade' || field === 'valorUnitario') {
                    const q = parseFloat(field === 'quantidade' ? value : atualizado.quantidade) || 0;
                    const vu = parseFloat(field === 'valorUnitario' ? value : atualizado.valorUnitario) || 0;
                    atualizado.valorTotal = parseFloat((q * vu).toFixed(2));
                }
                return atualizado;
            });
            return { ...prev, itens: novosItens };
        });
    };

    const valorTotalNotaCalculado = useMemo(() => {
        return formData.itens.reduce((acc, i) => acc + (parseFloat(i.valorTotal) || 0), 0);
    }, [formData.itens]);

    const handleSalvarNota = async (e) => {
        e.preventDefault();
        if (!formData.numeroNota.trim() || !formData.fornecedor.trim()) {
            alert("Por favor, preencha o número da nota e o fornecedor.");
            return;
        }

        const itensValidos = formData.itens.filter(i => i.descricao.trim() !== '');
        if (itensValidos.length === 0) {
            alert("Adicione pelo menos um item com descrição válida na nota.");
            return;
        }

        try {
            setSalvando(true);
            const payload = {
                numeroNota: formData.numeroNota,
                serie: formData.serie,
                chaveAcesso: formData.chaveAcesso,
                fornecedor: formData.fornecedor,
                cnpjFornecedor: formData.cnpjFornecedor,
                numeroEmpenho: formData.numeroEmpenho,
                dataEmissao: formData.dataEmissao,
                dataRecebimento: formData.dataRecebimento,
                valorTotal: valorTotalNotaCalculado,
                status: formData.status,
                observacoes: formData.observacoes,
                itens: itensValidos
            };

            if (formData.id) {
                await api.put(`/almoxarifado/notas-fiscais/${formData.id}`, payload);
            } else {
                await api.post('/almoxarifado/notas-fiscais', payload);
            }

            setModalCadastroAberto(false);
            carregarNotas();
        } catch (erro) {
            console.error("[SALVAR_NOTA_ERROR]", erro);
            alert(erro.response?.data?.erro || "Erro ao salvar nota fiscal.");
        } finally {
            setSalvando(false);
        }
    };

    const handleAlternarStatus = async (nota, novoStatus) => {
        try {
            await api.put(`/almoxarifado/notas-fiscais/${nota.id}`, { status: novoStatus });
            carregarNotas();
        } catch (erro) {
            console.error("[ALTERAR_STATUS_ERROR]", erro);
            alert("Erro ao atualizar status da nota fiscal.");
        }
    };

    const handleDeletarNota = async (id) => {
        if (!window.confirm("Tem certeza que deseja excluir esta Nota Fiscal e todos os seus itens?")) return;
        try {
            await api.delete(`/almoxarifado/notas-fiscais/${id}`);
            carregarNotas();
        } catch (erro) {
            console.error("[DELETAR_NOTA_ERROR]", erro);
            alert("Erro ao excluir nota fiscal.");
        }
    };

    const handleVerDetalhes = (nota) => {
        setNotaSelecionada(nota);
        setModalDetalhesAberto(true);
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'RECEBIDO':
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300"><CheckCircle2 className="w-3.5 h-3.5" /> Recebido (Já chegou)</span>;
            case 'CONFERIDO':
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-300"><Check className="w-3.5 h-3.5" /> Conferido</span>;
            case 'PENDENTE':
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300"><Clock className="w-3.5 h-3.5" /> Pendente</span>;
            case 'CANCELADO':
                return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300"><AlertCircle className="w-3.5 h-3.5" /> Cancelado</span>;
            default:
                return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">{status}</span>;
        }
    };

    return (
        <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            
            {/* CABEÇALHO DA PÁGINA */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="bg-emerald-600 p-3.5 rounded-2xl shadow-lg shadow-emerald-200 text-white">
                        <Receipt className="w-7 h-7" />
                    </div>
                    <div>
                        <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
                            Controle de Notas Fiscais
                        </h1>
                        <p className="text-xs lg:text-sm text-slate-500 font-medium mt-0.5">
                            Gestão de entradas com DANFE/Empenho no Almoxarifado Central
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleAbrirNovoModal}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 transition-all active:scale-95 text-sm"
                >
                    <Plus className="w-5 h-5" /> Lançar Nova Nota Fiscal
                </button>
            </div>

            {/* KPI METRICS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Total Faturado</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-1">
                        {metricas.totalFaturado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </h3>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Notas Registradas</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-1">
                        {metricas.quantidade} <span className="text-xs text-slate-400 font-normal">notas</span>
                    </h3>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Recebidas ("Já chegou")</p>
                    <h3 className="text-2xl font-black text-emerald-700 mt-1">
                        {metricas.recebidas}
                    </h3>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm">
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-wider">Conferidas</p>
                    <h3 className="text-2xl font-black text-blue-700 mt-1">
                        {metricas.conferidas}
                    </h3>
                </div>
            </div>

            {/* BARRA DE FILTROS E BUSCA */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                        type="text"
                        placeholder="Buscar por Fornecedor, NF, Empenho ou Chave..."
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 font-medium"
                    />
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                    <Filter className="w-4 h-4 text-slate-400" />
                    <select
                        value={filtroStatus}
                        onChange={(e) => setFiltroStatus(e.target.value)}
                        className="w-full md:w-48 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 font-medium"
                    >
                        <option value="">Todos os Status</option>
                        <option value="RECEBIDO">Recebido (Já chegou)</option>
                        <option value="CONFERIDO">Conferido</option>
                        <option value="PENDENTE">Pendente</option>
                        <option value="CANCELADO">Cancelado</option>
                    </select>
                </div>
            </div>

            {/* TABELA / CARDS (DESKTOP E MOBILE) */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                {carregando ? (
                    <div className="p-16 text-center text-slate-400 font-bold uppercase tracking-wider text-sm animate-pulse">
                        Carregando notas fiscais...
                    </div>
                ) : notasExibidas.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 italic">
                        Nenhuma nota fiscal encontrada com os filtros selecionados.
                    </div>
                ) : (
                    <>
                        {/* VISUALIZAÇÃO DESKTOP: TABELA COM NORMAS DE ORDENAÇÃO */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-black text-slate-600 uppercase tracking-wider">
                                        <HeaderOrdenavel campo="numeroNota" label="Nº NF / Série" sortConfig={sortConfig} onSort={alternarOrdenacao} className="px-6 py-4" />
                                        <HeaderOrdenavel campo="fornecedor" label="Fornecedor" sortConfig={sortConfig} onSort={alternarOrdenacao} className="px-6 py-4" />
                                        <HeaderOrdenavel campo="numeroEmpenho" label="Empenho" sortConfig={sortConfig} onSort={alternarOrdenacao} className="px-6 py-4" />
                                        <HeaderOrdenavel campo="dataRecebimento" label="Data Entrada" sortConfig={sortConfig} onSort={alternarOrdenacao} className="px-6 py-4" />
                                        <HeaderOrdenavel campo="valorTotal" label="Valor Total" align="right" sortConfig={sortConfig} onSort={alternarOrdenacao} className="px-6 py-4" />
                                        <HeaderOrdenavel campo="status" label="Status" align="center" sortConfig={sortConfig} onSort={alternarOrdenacao} className="px-6 py-4" />
                                        <th className="px-6 py-4 text-center">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {notasExibidas.map((nota) => (
                                        <tr key={nota.id} className="hover:bg-slate-50/80 transition-colors text-sm font-medium">
                                            <td className="px-6 py-4 font-mono font-bold text-emerald-700">
                                                NF #{nota.numeroNota} <span className="text-xs font-normal text-slate-400">(Sér. {nota.serie || '1'})</span>
                                            </td>
                                            <td className="px-6 py-4 font-semibold text-slate-900 uppercase">
                                                {nota.fornecedor}
                                                {nota.cnpjFornecedor && (
                                                    <span className="block text-[11px] font-normal text-slate-400 font-mono">
                                                        CNPJ: {nota.cnpjFornecedor}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 font-bold text-slate-700">
                                                {nota.numeroEmpenho || '—'}
                                            </td>
                                            <td className="px-6 py-4 font-mono text-slate-600">
                                                {new Date(nota.dataRecebimento).toLocaleDateString('pt-BR')}
                                            </td>
                                            <td className="px-6 py-4 text-right font-black text-slate-900">
                                                {nota.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {getStatusBadge(nota.status)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        onClick={() => handleVerDetalhes(nota)}
                                                        title="Ver Itens e Detalhes"
                                                        className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>

                                                    {nota.status === 'RECEBIDO' ? (
                                                        <button
                                                            onClick={() => handleAlternarStatus(nota, 'CONFERIDO')}
                                                            title="Marcar como Conferido"
                                                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                                                        >
                                                            <Check className="w-4 h-4" />
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleAlternarStatus(nota, 'RECEBIDO')}
                                                            title="Marcar como Recebido (Já chegou)"
                                                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                                                        >
                                                            <CheckCircle2 className="w-4 h-4" />
                                                        </button>
                                                    )}

                                                    <button
                                                        onClick={() => handleDeletarNota(nota.id)}
                                                        title="Excluir Nota Fiscal"
                                                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* VISUALIZAÇÃO MOBILE: CARDS EMPILHADOS */}
                        <div className="md:hidden divide-y divide-slate-100">
                            {notasExibidas.map((nota) => (
                                <div key={nota.id} className="p-4 space-y-3">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <span className="text-xs font-mono font-bold text-emerald-700">NF #{nota.numeroNota} (Sér. {nota.serie})</span>
                                            <h3 className="font-bold text-slate-900 uppercase text-sm">{nota.fornecedor}</h3>
                                        </div>
                                        <div>{getStatusBadge(nota.status)}</div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs font-medium bg-slate-50 p-2.5 rounded-xl">
                                        <div>
                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Empenho</span>
                                            {nota.numeroEmpenho || '—'}
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Data Entrada</span>
                                            {new Date(nota.dataRecebimento).toLocaleDateString('pt-BR')}
                                        </div>
                                        <div className="col-span-2 pt-1 border-t border-slate-200 flex justify-between items-center">
                                            <span className="text-slate-500">Valor Total:</span>
                                            <span className="font-black text-slate-900 text-sm">{nota.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        <button
                                            onClick={() => handleVerDetalhes(nota)}
                                            className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1"
                                        >
                                            <Eye className="w-3.5 h-3.5" /> Detalhes
                                        </button>

                                        {nota.status === 'RECEBIDO' ? (
                                            <button
                                                onClick={() => handleAlternarStatus(nota, 'CONFERIDO')}
                                                className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg flex items-center gap-1"
                                            >
                                                <Check className="w-3.5 h-3.5" /> Conferir
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleAlternarStatus(nota, 'RECEBIDO')}
                                                className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg flex items-center gap-1"
                                            >
                                                <CheckCircle2 className="w-3.5 h-3.5" /> Recebido
                                            </button>
                                        )}

                                        <button
                                            onClick={() => handleDeletarNota(nota.id)}
                                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* MODAL DE CADASTRO / EDIÇÃO DE NOTA FISCAL */}
            <Modal
                isOpen={modalCadastroAberto}
                onClose={() => setModalCadastroAberto(false)}
                title={formData.id ? "Editar Nota Fiscal" : "Lançar Nota Fiscal (Almoxarifado)"}
                variant="cyan"
                width="max-w-4xl"
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setModalCadastroAberto(false)}
                            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold rounded-xl"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleSalvarNota}
                            disabled={salvando}
                            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-lg flex items-center gap-2"
                        >
                            {salvando ? "Salvando..." : "Salvar Nota Fiscal"}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSalvarNota} className="space-y-6">
                    {/* DADOS DA NOTA */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">Nº da Nota Fiscal *</label>
                            <input
                                type="text"
                                required
                                value={formData.numeroNota}
                                onChange={(e) => setFormData({ ...formData, numeroNota: e.target.value })}
                                placeholder="ex: 50201"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">Série</label>
                            <input
                                type="text"
                                value={formData.serie}
                                onChange={(e) => setFormData({ ...formData, serie: e.target.value })}
                                placeholder="ex: 1"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">Nº Empenho / Ordem Compra</label>
                            <input
                                type="text"
                                value={formData.numeroEmpenho}
                                onChange={(e) => setFormData({ ...formData, numeroEmpenho: e.target.value })}
                                placeholder="ex: 2.137/2026"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="text-xs font-bold text-slate-700 block mb-1">Fornecedor (Razão Social) *</label>
                            <input
                                type="text"
                                required
                                value={formData.fornecedor}
                                onChange={(e) => setFormData({ ...formData, fornecedor: e.target.value })}
                                placeholder="ex: Comercial Terra Ltda"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">CNPJ Fornecedor</label>
                            <input
                                type="text"
                                value={formData.cnpjFornecedor}
                                onChange={(e) => setFormData({ ...formData, cnpjFornecedor: e.target.value })}
                                placeholder="ex: 08.659.585/0001-68"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div className="md:col-span-3">
                            <label className="text-xs font-bold text-slate-700 block mb-1">Chave de Acesso NF-e (44 Dígitos)</label>
                            <input
                                type="text"
                                maxLength={44}
                                value={formData.chaveAcesso}
                                onChange={(e) => setFormData({ ...formData, chaveAcesso: e.target.value })}
                                placeholder="ex: 3126 0708 6595 8500 0168 5500 1000 0050 2011 2983 9992"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-emerald-500 tracking-wider"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">Data de Emissão</label>
                            <input
                                type="date"
                                required
                                value={formData.dataEmissao}
                                onChange={(e) => setFormData({ ...formData, dataEmissao: e.target.value })}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">Data de Recebimento</label>
                            <input
                                type="date"
                                required
                                value={formData.dataRecebimento}
                                onChange={(e) => setFormData({ ...formData, dataRecebimento: e.target.value })}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:border-emerald-500"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-700 block mb-1">Status da Nota</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-700 outline-none focus:border-emerald-500"
                            >
                                <option value="RECEBIDO">Recebido (Já chegou)</option>
                                <option value="CONFERIDO">Conferido</option>
                                <option value="PENDENTE">Pendente</option>
                                <option value="CANCELADO">Cancelado</option>
                            </select>
                        </div>
                    </div>

                    {/* ITENS DA NOTA FISCAL */}
                    <div className="space-y-3 border-t border-slate-200 pt-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                                <Package className="w-4 h-4 text-emerald-600" /> Itens da Nota Fiscal
                            </h3>
                            <button
                                type="button"
                                onClick={handleAdicionarItemRow}
                                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                            >
                                <Plus className="w-3.5 h-3.5" /> Adicionar Item
                            </button>
                        </div>

                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                            {formData.itens.map((item, idx) => (
                                <div key={item.idTemp || idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                                    <div className="col-span-5 md:col-span-5">
                                        <input
                                            type="text"
                                            placeholder="Descrição do produto/material *"
                                            value={item.descricao}
                                            onChange={(e) => handleItemChange(item.idTemp, 'descricao', e.target.value)}
                                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none font-medium"
                                        />
                                    </div>
                                    <div className="col-span-2 md:col-span-2">
                                        <input
                                            type="text"
                                            placeholder="Unid (UN, CX)"
                                            value={item.unidade}
                                            onChange={(e) => handleItemChange(item.idTemp, 'unidade', e.target.value)}
                                            className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg outline-none font-mono text-center uppercase"
                                        />
                                    </div>
                                    <div className="col-span-2 md:col-span-2">
                                        <input
                                            type="number"
                                            step="any"
                                            placeholder="Qtd"
                                            value={item.quantidade}
                                            onChange={(e) => handleItemChange(item.idTemp, 'quantidade', e.target.value)}
                                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-center font-bold"
                                        />
                                    </div>
                                    <div className="col-span-2 md:col-span-2">
                                        <input
                                            type="number"
                                            step="0.01"
                                            placeholder="Val. Unit (R$)"
                                            value={item.valorUnitario}
                                            onChange={(e) => handleItemChange(item.idTemp, 'valorUnitario', e.target.value)}
                                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg outline-none text-right font-bold"
                                        />
                                    </div>
                                    <div className="col-span-1 text-center">
                                        <button
                                            type="button"
                                            onClick={() => handleRemoverItemRow(item.idTemp)}
                                            className="text-rose-500 hover:text-rose-700 p-1"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* RESUMO TOTAL DA NOTA NO FORM */}
                        <div className="flex justify-between items-center bg-slate-900 text-white p-3 rounded-xl">
                            <span className="text-xs font-bold uppercase tracking-wider">Valor Total da NF:</span>
                            <span className="text-base font-black">
                                {valorTotalNotaCalculado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">Observações / Anotações</label>
                        <textarea
                            rows={2}
                            value={formData.observacoes}
                            onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                            placeholder="ex: Já chegou / Entrega com ressalvas / Conferido por João..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-emerald-500 font-medium"
                        />
                    </div>
                </form>
            </Modal>

            {/* MODAL DE DETALHES DA NOTA FISCAL */}
            {notaSelecionada && (
                <Modal
                    isOpen={modalDetalhesAberto}
                    onClose={() => setModalDetalhesAberto(false)}
                    title={`Detalhes da Nota Fiscal #${notaSelecionada.numeroNota}`}
                    variant="primary"
                    width="max-w-3xl"
                >
                    <div className="space-y-6 text-sm">
                        <div className="flex justify-between items-start bg-slate-50 p-4 rounded-2xl border border-slate-200">
                            <div>
                                <h3 className="font-extrabold text-slate-900 text-base uppercase">{notaSelecionada.fornecedor}</h3>
                                {notaSelecionada.cnpjFornecedor && (
                                    <p className="text-xs text-slate-500 font-mono">CNPJ: {notaSelecionada.cnpjFornecedor}</p>
                                )}
                                <p className="text-xs text-slate-600 mt-1">
                                    Empenho: <span className="font-bold">{notaSelecionada.numeroEmpenho || 'N/I'}</span>
                                </p>
                            </div>
                            <div className="text-right">
                                {getStatusBadge(notaSelecionada.status)}
                                <p className="text-xs text-slate-400 mt-2">
                                    Registrado por: <span className="font-bold text-slate-700 uppercase">{notaSelecionada.usuarioRegistro?.nome || 'Admin'}</span>
                                </p>
                            </div>
                        </div>

                        {notaSelecionada.chaveAcesso && (
                            <div className="bg-slate-100 p-3 rounded-xl text-xs font-mono break-all border border-slate-200">
                                <span className="text-slate-500 font-bold block uppercase text-[10px]">Chave de Acesso NF-e:</span>
                                {notaSelecionada.chaveAcesso}
                            </div>
                        )}

                        <div>
                            <h4 className="font-bold text-slate-800 mb-2 uppercase text-xs">Itens Faturados ({notaSelecionada.itens?.length || 0})</h4>
                            <div className="border border-slate-200 rounded-2xl overflow-hidden">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-100 text-slate-600 font-bold uppercase">
                                        <tr>
                                            <th className="p-2.5">Cód</th>
                                            <th className="p-2.5">Descrição</th>
                                            <th className="p-2.5 text-center">Unid</th>
                                            <th className="p-2.5 text-center">Qtd</th>
                                            <th className="p-2.5 text-right">Unitário</th>
                                            <th className="p-2.5 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {(notaSelecionada.itens || []).map(item => (
                                            <tr key={item.id}>
                                                <td className="p-2.5 font-mono text-slate-400">{item.codigoProduto || '—'}</td>
                                                <td className="p-2.5 font-semibold text-slate-800 uppercase">{item.descricao}</td>
                                                <td className="p-2.5 text-center font-bold text-slate-600">{item.unidade}</td>
                                                <td className="p-2.5 text-center font-bold">{item.quantidade}</td>
                                                <td className="p-2.5 text-right font-mono">{item.valorUnitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                                <td className="p-2.5 text-right font-black text-slate-900">{item.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="bg-slate-900 text-white font-bold">
                                        <tr>
                                            <td colSpan="5" className="p-3 text-right uppercase text-xs">Valor Total da Nota:</td>
                                            <td className="p-3 text-right text-sm font-black">{notaSelecionada.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>

                        {notaSelecionada.observacoes && (
                            <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs text-amber-900">
                                <span className="font-bold block uppercase text-[10px] text-amber-700">Observações:</span>
                                {notaSelecionada.observacoes}
                            </div>
                        )}
                    </div>
                </Modal>
            )}
        </div>
    );
}
