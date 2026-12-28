/** Module discipline rules — write-guard
 * Run: npm run check:arch */
module.exports = {
	forbidden: [
		{
			name: 'zero-runtime-deps',
			comment: 'Zero npm dependencies at runtime: only node: builtins and the @earendil-works host',
			severity: 'error',
			from: { path: '(^|/)index\\.ts$' },
			to: { pathNot: '^(node:|child_process|fs|util|path|os|url$|(\\.\\./)*node_modules/@earendil-works/pi-coding-agent/)' },
		},
		{
			name: 'no-circular',
			comment: 'No circular dependencies (repository code only)',
			severity: 'error',
			from: { pathNot: 'node_modules' },
			to: { circular: true },
		},
	],
};
