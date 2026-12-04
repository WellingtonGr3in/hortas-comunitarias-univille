// Quem pode o quê no site, conforme o Manual do Usuário (docs/MANUAL_USUARIO.md).
// A API é quem garante a permissão; aqui só escondemos o que o perfil não pode usar.
import { jwtDecode } from 'jwt-decode'

export const PLATAFORMA = ['admin_plataforma']
export const ADMIN_ASSOCIACAO = ['admin_plataforma', 'admin_associacao_geral']
export const ADMINS = ['admin_plataforma', 'admin_associacao_geral', 'admin_horta_geral']
export const TODOS = [...ADMINS, 'canteirista']

export const NOMES_DOS_CARGOS = {
  admin_plataforma: 'Administrador da plataforma',
  admin_associacao_geral: 'Administrador de associação',
  admin_horta_geral: 'Administrador de horta',
  canteirista: 'Canteirista'
}

// Quem pode criar, editar e excluir em cada cadastro.
// Quem não está aqui só consulta. O admin de horta não abre Associações nem Hortas:
// quem configura as hortas é a associação.
export const ACOES = {
  associacoes: { criar: PLATAFORMA, editar: PLATAFORMA, excluir: PLATAFORMA },
  hortas: { criar: ADMIN_ASSOCIACAO, editar: ADMIN_ASSOCIACAO, excluir: ADMIN_ASSOCIACAO }
}

export function podeFazer(cargoSlug, cadastro, acao) {
  return (ACOES[cadastro]?.[acao] || []).includes(cargoSlug)
}

export function ehAdmin(cargoSlug) {
  return ADMINS.includes(cargoSlug)
}

// Rota sem meta.roles fica aberta para qualquer pessoa logada
export function podeAcessar(rota, cargoSlug) {
  const roles = rota?.meta?.roles
  return !roles || roles.includes(cargoSlug)
}

// Mostra o aviso de acesso negado (componente AvisoAcessoNegado, no App.vue)
export function avisarAcessoNegado(mensagem) {
  window.dispatchEvent(new CustomEvent('acesso-negado', { detail: { mensagem } }))
}

// Cargo do usuário logado, lido do token (mesma fonte que o guard do router usa)
export function cargoDoToken() {
  try {
    const token = localStorage.getItem('token')
    return token ? jwtDecode(token).cargo_slug || null : null
  } catch {
    return null
  }
}
