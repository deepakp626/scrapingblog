// src/Tiptap.tsx
import { useState, type ReactNode } from "react"
import { useEditor, EditorContent, Editor, useEditorState } from '@tiptap/react'
import { TextSelection } from '@tiptap/pm/state'
import { CellSelection, TableMap } from '@tiptap/pm/tables'
import {  BubbleMenu as TiptapBubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Highlight from '@tiptap/extension-highlight'
import Link from "@tiptap/extension-link";
import { TableKit } from "@tiptap/extension-table";
import { TableCell } from "@tiptap/extension-table/cell";
import { TableHeader } from "@tiptap/extension-table/header";
import { Toggle } from "@/components/ui/toggle"
import { BoldIcon, CodeIcon, HighlighterIcon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon, MinusIcon, PanelLeftClose, PanelLeftOpen, PanelTopClose, PanelTopOpen, PlusIcon, Quote, RedoIcon, StrikethroughIcon, Table2, Trash2, UnderlineIcon, UndoIcon, UnlinkIcon } from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const heightAttribute = {
  default: null,
  parseHTML: (element: HTMLElement) => {
    const height = Number.parseInt(element.style.height, 10);
    return Number.isFinite(height) ? height : null;
  },
  renderHTML: (attributes: { height?: number | null }) =>
    attributes.height ? { style: `height: ${attributes.height}px` } : {},
};

const ResizableTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      height: heightAttribute,
    };
  },
});

const ResizableTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      height: heightAttribute,
    };
  },
});

const getSelectedTableContext = (editor: Editor) => {
  const { selection } = editor.state;
  const resolved = selection instanceof CellSelection
    ? selection.$anchorCell
    : selection.$from;

  let tableDepth = -1;
  let cellDepth = -1;

  for (let depth = resolved.depth; depth > 0; depth -= 1) {
    const node = resolved.node(depth);
    if (node.type.name === "table") tableDepth = depth;
    if (node.type.name === "tableCell" || node.type.name === "tableHeader") {
      cellDepth = depth;
    }
  }

  if (tableDepth < 0) return null;

  if (selection instanceof CellSelection) {
    cellDepth = resolved.depth + 1;
  }

  if (cellDepth < 0) return null;

  const tableNode = resolved.node(tableDepth);
  const tablePos = resolved.before(tableDepth);
  const cellPos = selection instanceof CellSelection
    ? resolved.pos
    : resolved.before(cellDepth);
  const tableMap = TableMap.get(tableNode);
  const cellOffset = cellPos - tablePos - 1;
  const cellIndex = tableMap.map.indexOf(cellOffset);

  if (cellIndex < 0) return null;

  return {
    tableMap,
    tablePos,
    cellIndex,
    width: tableMap.width,
  };
};

const resizeSelectedColumn = (editor: Editor, delta: number) => {
  const context = getSelectedTableContext(editor);
  if (!context) return;

  const currentWidth =
    editor.getAttributes("tableCell").colwidth?.[0] ??
    editor.getAttributes("tableHeader").colwidth?.[0] ??
    120;
  const nextWidth = Math.min(600, Math.max(40, Number(currentWidth) + delta));
  const selectedColumn = context.cellIndex % context.width;
  const cellPositions = new Set<number>();

  context.tableMap.map.forEach((cellOffset, index) => {
    if (index % context.width === selectedColumn) {
      cellPositions.add(context.tablePos + 1 + cellOffset);
    }
  });

  let transaction = editor.state.tr;
  cellPositions.forEach((position) => {
    const cell = transaction.doc.nodeAt(position);
    if (!cell) return;
    transaction = transaction.setNodeMarkup(position, undefined, {
      ...cell.attrs,
      colwidth: [nextWidth],
    });
  });
  editor.view.dispatch(transaction);
};

const resizeSelectedRow = (editor: Editor, delta: number) => {
  const context = getSelectedTableContext(editor);
  if (!context) return;

  const currentHeight =
    editor.getAttributes("tableCell").height ??
    editor.getAttributes("tableHeader").height ??
    40;
  const nextHeight = Math.min(400, Math.max(24, Number(currentHeight) + delta));
  const selectedRow = Math.floor(context.cellIndex / context.width);
  const cellPositions = new Set<number>();

  context.tableMap.map.forEach((cellOffset, index) => {
    if (Math.floor(index / context.width) === selectedRow) {
      cellPositions.add(context.tablePos + 1 + cellOffset);
    }
  });

  let transaction = editor.state.tr;
  cellPositions.forEach((position) => {
    const cell = transaction.doc.nodeAt(position);
    if (!cell) return;
    transaction = transaction.setNodeMarkup(position, undefined, {
      ...cell.attrs,
      height: nextHeight,
    });
  });
  editor.view.dispatch(transaction);
};

const Tiptap = ({ content, onChange }: { content?: string, onChange?: (value: string) => void }) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight.configure({ multicolor: true }),
      Link.configure({
        HTMLAttributes: {
          class: "text-blue-600 underline hover:text-blue-700",
        },
      }),
      TableKit.configure({
        table: {
          resizable: true,
          handleWidth: 6,
          cellMinWidth: 40,
          lastColumnResizable: true,
          HTMLAttributes: {
            class: "w-full border-collapse",
          },
        },
        tableCell: false,
        tableHeader: false,
      }),
      ResizableTableCell.configure({
        HTMLAttributes: {
          class: "border border-slate-300 p-2",
        },
      }),
      ResizableTableHeader.configure({
        HTMLAttributes: {
          class: "border border-slate-300 bg-slate-100 p-2 font-semibold",
        },
      }),
    ], // define your extension array
    
    // es editor prop Ka throw OR tailwind class ka throw jo bhe toolbar ko jo style dhane hothe hai vo add kar saktha hu 
    editorProps: {
      attributes: {
        class:
        "prose  prose-sm sm: prose-base focus: outline-none max-w-none",
      },
    },
    content: content || '<p> Hello World! </p>', // initial content
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },

  })

  return (
    <>
      {
        editor && (
          <>
              {/* Toolbar */}
    <div
        className="top-16 sm:top-20 z-40 sticky flex flex-wrap gap-2 bg-white p-2 border-b shadow-sm"
    >
        <ToolBar editor={editor} />
    </div>
          
           <BubbleMenu editor={editor} /> 
          </>
        )
      }

      {/* ya editor content important hai esma editot object pass kiya hai */}
      <EditorContent className="mt-5 min-h-40 text-black" editor={editor} />




      {/* <FloatingMenu editor={editor}> |</FloatingMenu>
      <BubbleMenu editor={editor}> </BubbleMenu> */}
    </>
  )
}

export default Tiptap


const ToolBar = ({ editor }: { editor: Editor }) => {

  const editorState = useEditorState({
    editor, selector: (context) => {

      return {
        isBold: context.editor.isActive("bold") ?? false,
        isItalic: context.editor.isActive("italic") ?? false,
        isUnderline: context.editor.isActive("underline") ?? false,
        isStrike: context.editor.isActive("strike") ?? false,
        isHighlight: context.editor.isActive('highlight') ?? false,
        isCode: context.editor.isActive("code") ?? false,
        isBulletList: context.editor.isActive("bulletList") ?? false,
        isOrderedList: context.editor.isActive("orderedList") ?? false,
        isBlockquote: context.editor.isActive("blockquote") ?? false,
        isLink: context.editor.isActive("link") ?? false,
        canRedo: editor.can().redo(),
        canUndo: editor.can().undo(),
        isHeading1: context.editor.isActive("heading", { level: 1 }) ?? false,
        isHeading2: context.editor.isActive("heading", { level: 2 }) ?? false,
        isHeading3: context.editor.isActive("heading", { level: 3 }) ?? false,
        isHeading4: context.editor.isActive("heading", { level: 4 }) ?? false,
        isHeading5: context.editor.isActive("heading", { level: 5 }) ?? false,
        isHeading6: context.editor.isActive("heading", { level: 6 }) ?? false,
        isParagraph: context.editor.isActive("paragraph") ?? false,
        isTableActive: context.editor.isActive("table") ?? false,
        currentColumnWidth:
          context.editor.getAttributes("tableCell").colwidth?.[0] ??
          context.editor.getAttributes("tableHeader").colwidth?.[0] ??
          120,
        currentRowHeight:
          context.editor.getAttributes("tableCell").height ??
          context.editor.getAttributes("tableHeader").height ??
          40,
      }
    }
  })

  const handleHeadingChange = (value: string | null) => {
    if (!value) return;

    const level = value === "paragraph"
      ? null
      : Number.parseInt(value.replace("heading", ""), 10) as
        | 1
        | 2
        | 3
        | 4
        | 5
        | 6;
    const selection = editor.state.selection;

    if (
      selection instanceof TextSelection
      && !selection.empty
      && selection.$from.sameParent(selection.$to)
    ) {
      const from = selection.from;
      const to = selection.to;
      const fromAtBlockStart = selection.$from.parentOffset === 0;
      const toAtBlockEnd =
        selection.$to.parentOffset === selection.$to.parent.content.size;
      let chain = editor.chain().focus();

      if (!toAtBlockEnd) {
        chain = chain.setTextSelection(to).splitBlock();
      }

      if (!fromAtBlockStart) {
        chain = chain.setTextSelection(from).splitBlock();
      } else {
        chain = chain.setTextSelection(from);
      }

      if (level === null) {
        chain.setParagraph().run();
      } else {
        chain.setHeading({ level }).run();
      }
      return;
    }

    if (level === null) {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().setHeading({ level }).run();
    }
  }

  return (
    <>

      <div className="flex flex-wrap items-center gap-1.5" >
        
        <Select
          onValueChange={handleHeadingChange}
          value={
            editorState.isHeading1
            ? "heading1"
            : editorState.isHeading2
            ? "heading2"
            : editorState.isHeading3
                ? "heading3"
                : editorState.isHeading4
                  ? "heading4"
                  : editorState.isHeading5
                    ? "heading5"
                    : editorState.isHeading6
                    ? "heading6"
                      : "paragraph"

          }
          >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select a heading" />
            </SelectTrigger>
            <SelectContent>
            <SelectGroup>
            <SelectItem value="paragraph">Paragraph</SelectItem>
            <SelectItem value="heading1">Heading 1</SelectItem>
            <SelectItem value="heading2">Heading 2</SelectItem>
              <SelectItem value="heading3">Heading 3</SelectItem>
              <SelectItem value="heading4">Heading 4</SelectItem>
              <SelectItem value="heading5">Heading 5</SelectItem>
              <SelectItem value="heading6">Heading 6</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Toggle
          size="sm"
          variant="outline"
          aria-label='Toggle bookmark'
          onPressedChange={() => editor.chain().focus().toggleBold().run()}
          pressed={editorState.isBold}
        >
          <BoldIcon className="w-4 h-4" />

        </Toggle>

        <Toggle
          size="sm"
          variant="outline"
          aria-label='Toggle bookmark'
          pressed={editorState.isItalic}
          onPressedChange={() => editor.chain().focus().toggleItalic().run()}
        >
          <ItalicIcon className="w-4 h-4" />

        </Toggle>

        <Toggle
          size="sm"
          variant="outline"
          aria-label='Toggle bookmark'
          pressed={editorState.isUnderline}
          onPressedChange={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="w-4 h-4" />

        </Toggle>

        <Toggle
          size="sm"
          variant="outline"
          aria-label="Toggle strikethrough"
          pressed={editorState.isStrike}
          onPressedChange={() => editor.chain().focus().toggleStrike().run()}
        >  <StrikethroughIcon className="w-4 h-4" />

        </Toggle>


        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isHighlight}
          onPressedChange={() =>
            editor.chain().focus().toggleHighlight({ color: "#fdeb80" }).run()
          }
          aria-label="Toggle highlight"
        >
          <HighlighterIcon className="w-4 h-4" />
        </Toggle>


        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isCode}
          onPressedChange={(() => editor.chain().focus().toggleCode().run())}
          aria-label="Toggle code"
        >
          <CodeIcon className="w-4 h-4" />
        </Toggle>

        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isBulletList}
          onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Toggle bullet list" >
          <ListIcon className="w-4 h-4" />
        </Toggle>

        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isOrderedList}
          onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Toggle ordered list">
          <ListOrderedIcon className="w-4 h-4" />
        </Toggle>

        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isBlockquote}
          onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Toggle blockquote">
          <Quote className="w-4 h-4" />
        </Toggle>


        {editorState.isLink ? (<Toggle
          pressed
          variant='outline'
          onPressedChange={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
          aria-label="Toggle link">
          <UnlinkIcon className="w-4 h-4" />
        </Toggle >
        ) : (<LinkComponent editor={editor}>
          <Toggle size="sm" aria-label="Toggle link">
            <LinkIcon className="w-4 h-4" />
          </Toggle>
        </LinkComponent>
        )}

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editorState.canUndo}
          aria-label="Undo" >
          <UndoIcon className="w-4 h-4" />
        </Button >


        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editorState.canRedo}
          aria-label="Redo" >
          <RedoIcon className="w-4 h-4" />
        </Button >

        <TableComponent editor={editor} />

        {editorState.isTableActive && (
          <>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => resizeSelectedColumn(editor, -10)}
              aria-label="Decrease selected column width"
              title="Decrease column width"
            >
              <MinusIcon className="w-3.5 h-3.5" />
            </Button>
            <span className="inline-flex items-center px-1 text-xs text-slate-500" title="Selected column width">
              W {Number(editorState.currentColumnWidth)}px
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => resizeSelectedColumn(editor, 10)}
              aria-label="Increase selected column width"
              title="Increase column width"
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => resizeSelectedRow(editor, -4)}
              aria-label="Decrease selected row height"
              title="Decrease row height"
            >
              <MinusIcon className="w-3.5 h-3.5" />
            </Button>
            <span className="inline-flex items-center px-1 text-xs text-slate-500" title="Selected row height">
              H {Number(editorState.currentRowHeight)}px
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => resizeSelectedRow(editor, 4)}
              aria-label="Increase selected row height"
              title="Increase row height"
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => editor.chain().focus().addRowAfter().run()}
              aria-label="Add row after current row"
            >
              <PanelTopOpen className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              aria-label="Add column after current column"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => editor.chain().focus().deleteRow().run()}
              aria-label="Delete current row"
            >
              <PanelTopClose className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => editor.chain().focus().deleteColumn().run()}
              aria-label="Delete current column"
            >
              <PanelLeftClose className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => editor.chain().focus().deleteTable().run()}
              aria-label="Delete table"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </>
        )}






        {/* <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={editorState.isBold  ? 'is-active' : ''}
        >
          Bold
        </button> */}
  </div>
      </>
    )
}

function TableComponent({ editor }: { editor: Editor }) {
  const [rows, setRows] = useState("3");
  const [columns, setColumns] = useState("3");
  const [isTablePopoverOpen, setIsTablePopoverOpen] = useState(false);

  const handleInsertTable = () => {
    const rowCount = Math.min(20, Math.max(1, Number.parseInt(rows, 10) || 1));
    const columnCount = Math.min(20, Math.max(1, Number.parseInt(columns, 10) || 1));

    editor
      .chain()
      .focus()
      .insertTable({
        rows: rowCount,
        cols: columnCount,
        withHeaderRow: true,
      })
      .run();

    setRows(String(rowCount));
    setColumns(String(columnCount));
    setIsTablePopoverOpen(false);
  };

  return (
    <Popover open={isTablePopoverOpen} onOpenChange={setIsTablePopoverOpen}>
      <PopoverTrigger>
        <Toggle size="sm" variant="outline" aria-label="Insert table">
          <Table2 className="w-4 h-4" />
        </Toggle>
      </PopoverTrigger>
      <PopoverContent className="p-4 w-80">
        <div className="flex flex-col gap-4">
          <h3 className="font-medium">Insert Table</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="table-row-count" className="text-xs font-medium">
                Rows
              </label>
              <Input
                id="table-row-count"
                type="number"
                min={1}
                max={20}
                value={rows}
                onChange={(event) => setRows(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="table-column-count" className="text-xs font-medium">
                Columns
              </label>
              <Input
                id="table-column-count"
                type="number"
                min={1}
                max={20}
                value={columns}
                onChange={(event) => setColumns(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    handleInsertTable();
                  }
                }}
              />
            </div>
          </div>
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsTablePopoverOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleInsertTable}>
              Insert
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function LinkComponent({ editor, children, }: { editor: Editor; children: ReactNode; }) {
  const [linkUrl, setLinkUrl] = useState("");
  const [isLinkPopoverOpen, setIsLinkPopoverOpen] = useState(false);

  const handleSetLink = () => {
    if (linkUrl) {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: linkUrl })
        .run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setIsLinkPopoverOpen(false);
    setLinkUrl("");
  };

  return (
    <Popover open={isLinkPopoverOpen} onOpenChange={setIsLinkPopoverOpen}>
      <PopoverTrigger>{children}</PopoverTrigger>
      {/* // this is the main */}
      {/* trigger point */}
      <PopoverContent className="p-4 w-80">
        <div className="flex flex-col gap-4">
          <h3 className="font-medium">Insert Link</h3>
          <Input
            placeholder="https://example.com"
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSetLink();
              }
            }}

          />
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => setIsLinkPopoverOpen(false)} >
              Cancel
            </Button>
            <Button onClick={() => handleSetLink()}>Save</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>

  );
}


const BubbleMenu = ({editor}: {editor: Editor}) => {
  const editorState = useEditorState({
    editor,
    selector: (context) => ({
      isBold: context.editor.isActive("bold") ?? false,
        isItalic: context.editor.isActive("italic") ?? false,
        isUnderline: context.editor.isActive("underline") ?? false,
        isStrike: context.editor.isActive("strike") ?? false,
        isHighlight: context.editor.isActive('highlight') ?? false,
        isCode: context.editor.isActive("code") ?? false,
        isBulletList: context.editor.isActive("bulletList") ?? false,
        isOrderedList: context.editor.isActive("orderedList") ?? false,
        isBlockquote: context.editor.isActive("blockquote") ?? false,
        isLink: context.editor.isActive("link") ?? false,
        
    })
  })

  return (
    <>
    <TiptapBubbleMenu editor={editor}>
        
                 <Toggle
          size="sm"
          variant="outline"
          aria-label='Toggle bookmark'
          onPressedChange={() => editor.chain().focus().toggleBold().run()}
          pressed={editorState.isBold}
        >
          <BoldIcon className="w-4 h-4" />

        </Toggle>

        <Toggle
          size="sm"
          variant="outline"
          aria-label='Toggle bookmark'
          pressed={editorState.isItalic}
          onPressedChange={() => editor.chain().focus().toggleItalic().run()}
        >
          <ItalicIcon className="w-4 h-4" />

        </Toggle>

        <Toggle
          size="sm"
          variant="outline"
          aria-label='Toggle bookmark'
          pressed={editorState.isUnderline}
          onPressedChange={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="w-4 h-4" />

        </Toggle>

        <Toggle
          size="sm"
          variant="outline"
          aria-label="Toggle strikethrough"
          pressed={editorState.isStrike}
          onPressedChange={() => editor.chain().focus().toggleStrike().run()}
        >  <StrikethroughIcon className="w-4 h-4" />

        </Toggle>


        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isHighlight}
          onPressedChange={() =>
            editor.chain().focus().toggleHighlight({ color: "#fdeb80" }).run()
          }
          aria-label="Toggle highlight"
        >
          <HighlighterIcon className="w-4 h-4" />
        </Toggle>


        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isCode}
          onPressedChange={(() => editor.chain().focus().toggleCode().run())}
          aria-label="Toggle code"
        >
          <CodeIcon className="w-4 h-4" />
        </Toggle>

        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isBulletList}
          onPressedChange={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Toggle bullet list" >
          <ListIcon className="w-4 h-4" />
        </Toggle>

        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isOrderedList}
          onPressedChange={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Toggle ordered list">
          <ListOrderedIcon className="w-4 h-4" />
        </Toggle>

        <Toggle
          size="sm"
          variant='outline'
          pressed={editorState.isBlockquote}
          onPressedChange={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Toggle blockquote">
          <Quote className="w-4 h-4" />
        </Toggle>


        {editorState.isLink ? (<Toggle
          pressed
          variant='outline'
          onPressedChange={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}
          aria-label="Toggle link">
          <UnlinkIcon className="w-4 h-4" />
        </Toggle >
        ) : (<LinkComponent editor={editor}>
          <Toggle size="sm" aria-label="Toggle link">
            <LinkIcon className="w-4 h-4" />
          </Toggle>
        </LinkComponent>
        )}

      </TiptapBubbleMenu>
    </>
  )
}