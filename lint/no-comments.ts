import { definePlugin, defineRule } from '@oxlint/plugins';

const noComments = defineRule({
  meta: {
    type: 'suggestion',
    messages: {
      comment: 'Code should be self-explanatory: say it with names and structure instead of a comment.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          context.report({ loc: comment.loc, messageId: 'comment' });
        }
      },
    };
  },
});

export default definePlugin({
  meta: { name: 'self-explanatory' },
  rules: { 'no-comments': noComments },
});
