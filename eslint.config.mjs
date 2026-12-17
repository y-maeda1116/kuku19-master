// security-base の共通設定（configs/eslint.config.base.mjs）に、このリポジトリの実行環境を足したもの。
import securityBase from './configs/eslint.config.base.mjs';

export default [
  ...securityBase,
  {
    ignores: [
      'test-results/',
      'playwright-report/',
      // TypeScript 7 は typescript-eslint の対応範囲外（peer typescript <6.1.0）のため、
      // .ts / .tsx は ESLint の対象にしない。型は tsc、依存の脆弱性は npm audit が見る。
      '**/*.ts',
      '**/*.tsx',
    ],
  },
];
