export function assetPlayer(teamId, kit, playerId) {
	return `assets/teams/${teamId}/kit${kit}/${playerId}.jpg`;
}

export function assetLogo(teamId) {
	return `assets/teams/${teamId}/logo.png`;
}
