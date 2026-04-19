// Created: 2026-04-19
// Updated: 2026-04-19 - Step 4: 진행률, 필터링, 모바일 최적화
"use strict";

// ============================================================================
// 상수 정의
// ============================================================================
const STORAGE_KEY = "todoApp.todos.v1";
const CATEGORIES = ["work", "personal", "study"];
const CATEGORY_LABELS = {
    work: "업무",
    personal: "개인",
    study: "공부"
};

// ============================================================================
// 상태 관리
// ============================================================================
const state = {
    todos: [],
    filter: "all"
};

// ============================================================================
// DOM 요소 캐싱
// ============================================================================
let $todoForm;
let $todoInput;
let $categorySelect;
let $todoList;
let $progressSection;
let $filterSection;

// ============================================================================
// ID 생성 유틸리티
// ============================================================================
/**
 * 고유 ID를 생성한다.
 * @returns {string} UUID 또는 타임스탬프 기반 ID
 */
function generateId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// ============================================================================
// 저장소 함수
// ============================================================================
/**
 * localStorage에서 todos 배열을 읽어온다.
 * @returns {Array} Todo 객체 배열, 실패 시 빈 배열
 */
function loadTodos() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) {
            return [];
        }
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed;
    } catch (error) {
        return [];
    }
}

/**
 * todos 배열을 localStorage에 저장한다.
 * @param {Array} todos - 저장할 Todo 배열
 */
function saveTodos(todos) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (error) {
        // Private 모드 등에서 실패 가능
    }
}

// ============================================================================
// CRUD 함수
// ============================================================================
/**
 * 새로운 Todo를 생성하고 저장한다.
 * @param {string} title - 할일 제목
 * @param {string} category - 카테고리 (work/personal/study)
 * @returns {Object|null} 생성된 Todo 객체, 유효하지 않으면 null
 */
function createTodo(title, category) {
    if (typeof title !== "string") {
        return null;
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle === "") {
        return null;
    }
    if (!CATEGORIES.includes(category)) {
        return null;
    }

    const finalTitle = trimmedTitle.length > 100
        ? trimmedTitle.substring(0, 100)
        : trimmedTitle;

    const now = new Date().toISOString();
    const newTodo = {
        id: generateId(),
        title: finalTitle,
        category: category,
        completed: false,
        createdAt: now,
        updatedAt: now
    };

    state.todos.push(newTodo);
    saveTodos(state.todos);

    return newTodo;
}

/**
 * 기존 Todo를 부분 갱신한다.
 * @param {string} id - Todo ID
 * @param {Object} patch - 갱신할 필드 (title, category, completed)
 * @returns {Object|null} 갱신된 Todo 객체, 실패 시 null
 */
function updateTodo(id, patch) {
    const index = state.todos.findIndex(todo => todo.id === id);
    if (index === -1) {
        return null;
    }

    const todo = state.todos[index];
    const updatedTodo = { ...todo };

    if (patch.hasOwnProperty("title")) {
        if (typeof patch.title !== "string") {
            return null;
        }
        const trimmedTitle = patch.title.trim();
        if (trimmedTitle === "") {
            return null;
        }
        updatedTodo.title = trimmedTitle.length > 100
            ? trimmedTitle.substring(0, 100)
            : trimmedTitle;
    }

    if (patch.hasOwnProperty("category")) {
        if (!CATEGORIES.includes(patch.category)) {
            return null;
        }
        updatedTodo.category = patch.category;
    }

    if (patch.hasOwnProperty("completed")) {
        updatedTodo.completed = Boolean(patch.completed);
    }

    updatedTodo.updatedAt = new Date().toISOString();
    state.todos[index] = updatedTodo;
    saveTodos(state.todos);

    return updatedTodo;
}

/**
 * Todo를 삭제한다.
 * @param {string} id - 삭제할 Todo ID
 * @returns {boolean} 삭제 성공 여부
 */
function deleteTodo(id) {
    const initialLength = state.todos.length;
    state.todos = state.todos.filter(todo => todo.id !== id);

    if (state.todos.length === initialLength) {
        return false;
    }

    saveTodos(state.todos);
    return true;
}

/**
 * Todo의 완료 상태를 토글한다.
 * @param {string} id - Todo ID
 * @returns {Object|null} 갱신된 Todo 객체, 실패 시 null
 */
function toggleTodo(id) {
    const todo = state.todos.find(t => t.id === id);
    if (!todo) {
        return null;
    }
    return updateTodo(id, { completed: !todo.completed });
}

/**
 * Todo 목록의 통계를 계산한다.
 * @param {Array} todoList - Todo 배열
 * @returns {Object} 통계 객체
 */
function getStats(todoList) {
    const stats = {
        total: 0,
        completed: 0,
        byCategory: {
            work: { total: 0, completed: 0 },
            personal: { total: 0, completed: 0 },
            study: { total: 0, completed: 0 }
        }
    };

    for (const todo of todoList) {
        stats.total++;
        if (todo.completed) {
            stats.completed++;
        }

        const cat = todo.category;
        if (stats.byCategory[cat]) {
            stats.byCategory[cat].total++;
            if (todo.completed) {
                stats.byCategory[cat].completed++;
            }
        }
    }

    return stats;
}

// ============================================================================
// 렌더링 함수
// ============================================================================
/**
 * 전체 앱을 리렌더링한다.
 */
function renderApp() {
    renderProgress();
    renderFilters();
    renderList();
}

/**
 * 진행률 섹션을 렌더링한다.
 */
function renderProgress() {
    const stats = getStats(state.todos);
    const percent = stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100);

    $progressSection.innerHTML = "";

    // 전체 진행률 컨테이너
    const $container = document.createElement("div");
    $container.className = "progress-container";

    // 진행률 텍스트
    const $text = document.createElement("div");
    $text.className = "progress-text";
    $text.textContent = `완료 ${stats.completed} / 전체 ${stats.total} (${percent}%)`;

    // 진행률 바 컨테이너
    const $barContainer = document.createElement("div");
    $barContainer.className = "progress-bar-container";

    // 진행률 바
    const $bar = document.createElement("div");
    $bar.className = "progress-bar";
    $bar.style.width = `${percent}%`;

    $barContainer.appendChild($bar);

    // 카테고리별 통계
    const $categories = document.createElement("div");
    $categories.className = "progress-categories";

    for (const cat of CATEGORIES) {
        const catStats = stats.byCategory[cat];
        const $catItem = document.createElement("span");
        $catItem.className = `progress-cat progress-cat--${cat}`;
        $catItem.textContent = `${CATEGORY_LABELS[cat]} ${catStats.completed}/${catStats.total}`;
        $categories.appendChild($catItem);
    }

    $container.appendChild($text);
    $container.appendChild($barContainer);
    $container.appendChild($categories);

    $progressSection.appendChild($container);
}

/**
 * 필터 버튼 상태를 갱신한다.
 */
function renderFilters() {
    const buttons = $filterSection.querySelectorAll("button");
    buttons.forEach(btn => {
        const filter = btn.dataset.filter;
        if (filter === state.filter) {
            btn.classList.add("active");
        } else {
            btn.classList.remove("active");
        }
    });
}

/**
 * Todo 목록을 렌더링한다.
 */
function renderList() {
    $todoList.innerHTML = "";

    // 필터링
    let filteredTodos = state.todos;
    if (state.filter !== "all") {
        filteredTodos = state.todos.filter(todo => todo.category === state.filter);
    }

    // 빈 상태 처리
    if (filteredTodos.length === 0) {
        const $empty = document.createElement("li");
        $empty.className = "empty-message";
        if (state.filter === "all") {
            $empty.textContent = "할일을 추가해보세요";
        } else {
            $empty.textContent = "이 카테고리에 할일이 없습니다";
        }
        $todoList.appendChild($empty);
        return;
    }

    for (const todo of filteredTodos) {
        const $item = renderTodoItem(todo);
        $todoList.appendChild($item);
    }
}

/**
 * 개별 Todo 아이템을 생성한다.
 * @param {Object} todo - Todo 객체
 * @returns {HTMLElement} li 요소
 */
function renderTodoItem(todo) {
    const $li = document.createElement("li");
    $li.className = "todo-item";
    $li.dataset.id = todo.id;

    if (todo.completed) {
        $li.classList.add("completed");
    }

    // 체크박스
    const $checkbox = document.createElement("input");
    $checkbox.type = "checkbox";
    $checkbox.className = "todo-checkbox";
    $checkbox.checked = todo.completed;
    $checkbox.setAttribute("aria-label", "완료 체크");

    // 제목
    const $title = document.createElement("span");
    $title.className = "todo-title";
    $title.textContent = todo.title;

    // 카테고리 뱃지
    const $badge = document.createElement("span");
    $badge.className = `todo-badge todo-badge--${todo.category}`;
    $badge.textContent = CATEGORY_LABELS[todo.category];

    // 액션 버튼 컨테이너
    const $actions = document.createElement("div");
    $actions.className = "todo-actions";

    // 수정 버튼
    const $editBtn = document.createElement("button");
    $editBtn.type = "button";
    $editBtn.className = "todo-btn todo-btn--edit";
    $editBtn.textContent = "수정";
    $editBtn.setAttribute("aria-label", "수정");

    // 삭제 버튼
    const $deleteBtn = document.createElement("button");
    $deleteBtn.type = "button";
    $deleteBtn.className = "todo-btn todo-btn--delete";
    $deleteBtn.textContent = "삭제";
    $deleteBtn.setAttribute("aria-label", "삭제");

    $actions.appendChild($editBtn);
    $actions.appendChild($deleteBtn);

    $li.appendChild($checkbox);
    $li.appendChild($title);
    $li.appendChild($badge);
    $li.appendChild($actions);

    return $li;
}

/**
 * Todo 아이템을 인라인 편집 모드로 전환한다.
 * @param {HTMLElement} $li - li 요소
 * @param {Object} todo - Todo 객체
 */
function renderEditMode($li, todo) {
    $li.classList.add("editing");
    $li.innerHTML = "";

    // 제목 입력
    const $input = document.createElement("input");
    $input.type = "text";
    $input.className = "edit-input";
    $input.value = todo.title;

    // 카테고리 선택
    const $select = document.createElement("select");
    $select.className = "edit-select";
    for (const cat of CATEGORIES) {
        const $option = document.createElement("option");
        $option.value = cat;
        $option.textContent = CATEGORY_LABELS[cat];
        if (cat === todo.category) {
            $option.selected = true;
        }
        $select.appendChild($option);
    }

    // 버튼 컨테이너
    const $actions = document.createElement("div");
    $actions.className = "edit-actions";

    // 저장 버튼
    const $saveBtn = document.createElement("button");
    $saveBtn.type = "button";
    $saveBtn.className = "edit-btn edit-btn--save";
    $saveBtn.textContent = "저장";

    // 취소 버튼
    const $cancelBtn = document.createElement("button");
    $cancelBtn.type = "button";
    $cancelBtn.className = "edit-btn edit-btn--cancel";
    $cancelBtn.textContent = "취소";

    $actions.appendChild($saveBtn);
    $actions.appendChild($cancelBtn);

    $li.appendChild($input);
    $li.appendChild($select);
    $li.appendChild($actions);

    $input.focus();
    $input.select();
}

// ============================================================================
// 이벤트 핸들러
// ============================================================================
/**
 * 폼 제출 이벤트 핸들러 (Todo 추가)
 * @param {Event} e - 이벤트 객체
 */
function handleFormSubmit(e) {
    e.preventDefault();

    const title = $todoInput.value;
    const category = $categorySelect.value;

    const newTodo = createTodo(title, category);
    if (newTodo) {
        $todoInput.value = "";
        renderApp();
    }
}

/**
 * Todo 목록 클릭 이벤트 핸들러 (수정/삭제/저장/취소)
 * @param {Event} e - 이벤트 객체
 */
function handleListClick(e) {
    const $target = e.target;
    const $li = $target.closest(".todo-item");

    if (!$li) return;

    const id = $li.dataset.id;
    const todo = state.todos.find(t => t.id === id);

    if (!todo) return;

    // 삭제 버튼
    if ($target.classList.contains("todo-btn--delete")) {
        if (confirm("삭제할까요?")) {
            deleteTodo(id);
            renderApp();
        }
        return;
    }

    // 수정 버튼
    if ($target.classList.contains("todo-btn--edit")) {
        renderEditMode($li, todo);
        return;
    }

    // 저장 버튼 (편집 모드)
    if ($target.classList.contains("edit-btn--save")) {
        const $input = $li.querySelector(".edit-input");
        const $select = $li.querySelector(".edit-select");
        const newTitle = $input.value;
        const newCategory = $select.value;

        const updated = updateTodo(id, { title: newTitle, category: newCategory });
        if (updated) {
            renderApp();
        }
        return;
    }

    // 취소 버튼 (편집 모드)
    if ($target.classList.contains("edit-btn--cancel")) {
        renderApp();
        return;
    }
}

/**
 * Todo 목록 change 이벤트 핸들러 (체크박스 토글)
 * @param {Event} e - 이벤트 객체
 */
function handleListChange(e) {
    const $target = e.target;

    if ($target.classList.contains("todo-checkbox")) {
        const $li = $target.closest(".todo-item");
        if (!$li) return;

        const id = $li.dataset.id;
        toggleTodo(id);
        renderApp();
    }
}

/**
 * Todo 목록 키보드 이벤트 핸들러 (Enter 저장, Esc 취소)
 * @param {Event} e - 이벤트 객체
 */
function handleListKeydown(e) {
    const $li = e.target.closest(".todo-item.editing");
    if (!$li) return;

    const id = $li.dataset.id;

    // Enter로 저장
    if (e.key === "Enter" && e.target.classList.contains("edit-input")) {
        e.preventDefault();
        const $input = $li.querySelector(".edit-input");
        const $select = $li.querySelector(".edit-select");
        const newTitle = $input.value;
        const newCategory = $select.value;

        const updated = updateTodo(id, { title: newTitle, category: newCategory });
        if (updated) {
            renderApp();
        }
        return;
    }

    // Esc로 취소
    if (e.key === "Escape") {
        renderApp();
        return;
    }
}

/**
 * 필터 버튼 클릭 이벤트 핸들러
 * @param {Event} e - 이벤트 객체
 */
function handleFilterClick(e) {
    const $target = e.target;

    if ($target.tagName !== "BUTTON") return;

    const filter = $target.dataset.filter;
    if (!filter) return;

    state.filter = filter;
    renderApp();
}

// ============================================================================
// 초기화
// ============================================================================
/**
 * 앱을 초기화한다.
 */
function init() {
    // DOM 요소 캐싱
    $todoForm = document.getElementById("todo-form");
    $todoInput = document.getElementById("todo-input");
    $categorySelect = document.getElementById("category-select");
    $todoList = document.getElementById("todo-list");
    $progressSection = document.getElementById("progress-section");
    $filterSection = document.getElementById("filter-section");

    // 상태 초기화
    state.todos = loadTodos();

    // 이벤트 바인딩
    $todoForm.addEventListener("submit", handleFormSubmit);
    $todoList.addEventListener("click", handleListClick);
    $todoList.addEventListener("change", handleListChange);
    $todoList.addEventListener("keydown", handleListKeydown);
    $filterSection.addEventListener("click", handleFilterClick);

    // 초기 렌더링
    renderApp();
}

// DOM 로드 후 초기화
document.addEventListener("DOMContentLoaded", init);
